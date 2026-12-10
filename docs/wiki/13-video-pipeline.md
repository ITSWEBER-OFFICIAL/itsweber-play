# Video Pipeline

> 🇩🇪 [Deutsche Version](de/13-video-pipeline.md)

---

Videos go through a 5-stage pipeline from upload to playback. Each stage is handled by the BullMQ worker (`apps/worker`) and tracked in the database. The frontend receives real-time progress updates via WebSocket.

---

## Pipeline Overview

```
[1] Intake → [2] Probe → [3] Thumbnails → [4] Transcode → [5] Finalize
```

| Stage | Worker task | DB status during |
|---|---|---|
| 1 — Intake | `intake` | `uploading` |
| 2 — Probe | `probe` | `probing` |
| 3 — Thumbnails | `thumbnails` | `processing` |
| 4 — Transcode | `transcode` | `transcoding` |
| 5 — Finalize | `finalize` | `ready` |

---

## Stage 1: Intake

The client uploads the file using the **tus.io resumable upload protocol**. This allows large files to be uploaded in chunks and resumed after a connection drop.

- API endpoint receives the tus upload and streams chunks directly to MinIO bucket `play-raw/`
- Upload progress is broadcast to the uploader via WebSocket: `video.uploadProgress`
- Once the full file is received, the intake job is marked complete and the probe job is enqueued

```
Client → tus chunks → API → MinIO play-raw/[videoId]/original.[ext]
                                       ↓
                               BullMQ: probe job enqueued
```

---

## Stage 2: Probe

`ffprobe` runs against the uploaded file to extract technical metadata.

**Extracted fields:**

| Field | Description |
|---|---|
| Duration | Total length in seconds |
| Resolution | Width × height in pixels |
| Video codec | e.g. `h264`, `hevc`, `vp9` |
| Audio codec | e.g. `aac`, `opus` |
| Bitrate | Total bitrate in kbps |
| Frame rate | Frames per second |
| Color space | e.g. `yuv420p` |

The extracted data is written to the video record in the database. On completion, the thumbnails job is enqueued.

---

## Stage 3: Thumbnails

FFmpeg extracts **5 candidate frames** evenly distributed across the video duration.

- Frames are saved as JPEG to MinIO `play-thumbs/[videoId]/thumb-0.jpg` … `thumb-4.jpg`
- The uploader is notified and can select their preferred thumbnail in Studio (`/studio/videos/[id]`)
- If no selection is made, `thumb-2` (the middle frame) is used as the default

---

## Stage 4: Transcode

FFmpeg converts the source file to **HLS (HTTP Live Streaming)** with multiple quality variants.

### Quality Variants

| Resolution | Video bitrate | Audio bitrate | Condition |
|---|---|---|---|
| 1080p | 5 Mbps | 192 kbps | Source resolution ≥ 1080p |
| 720p | 2.8 Mbps | 128 kbps | Always generated |
| 480p | 1.2 Mbps | 128 kbps | Always generated |
| 360p | 0.6 Mbps | 96 kbps | Always generated |

Variants above the source resolution are skipped. A 480p source will only produce 480p and 360p.

### HLS Output Format

- **Segment container:** fMP4 (fragmented MP4)
- **Segment duration:** 4 seconds
- **Video codec:** H.264 (libx264), `yuv420p`, `fast` preset
- **Audio codec:** AAC-LC
- **Master playlist:** `master.m3u8` — lists all quality variants with bandwidth hints
- **Per-quality playlists:** `[quality]/index.m3u8`
- **Output location:** MinIO `play-videos/[videoId]/`

### Transcode Progress

Progress (0–100%) is emitted via WebSocket event `video.processingProgress` as FFmpeg reports frame count.

---

## Stage 5: Finalize

Once all HLS segments are written to MinIO:

1. Video record in database is updated: `status → ready`, `playbackUrl` set
2. WebSocket event `video.processingProgress` sends `{ progress: 100, status: "ready" }`
3. Signed playback URLs are generated (1-hour expiry for `private` and `logged_in` visibility)
4. The video becomes visible in the creator's Studio and in public feeds (per visibility setting)

---

## External Import (yt-dlp)

Creators can import videos from external platforms by providing a URL.

**Workflow:**

1. Creator submits a URL in Studio → `/studio/import`
2. Worker runs `yt-dlp` to download the video and extract metadata
3. Title, description, tags, and thumbnail are pre-filled in the Studio edit form
4. **Default visibility: `private`** — the creator reviews and publishes manually
5. The downloaded file enters the normal pipeline at Stage 2 (Probe)

Supported sources: any platform supported by yt-dlp (YouTube, Vimeo, and hundreds of others).

---

## Auto-Captions (Whisper) — v0.3

Whisper.cpp integration for automatic speech-to-text transcription.

- **Model:** configurable (default: `base.en` for speed, `medium` for accuracy)
- **Language detection:** automatic, with manual override
- **Output format:** SRT subtitle file, stored in MinIO alongside HLS segments
- **Player integration:** caption track selectable in HLS.js player
- Transcription runs as a separate BullMQ job after Stage 5, so it does not block playback availability

---

## Playback

**Player:** HLS.js (client-side, no plugin required)

- **Adaptive bitrate switching:** HLS.js monitors bandwidth and switches quality automatically
- **Manual quality selection:** viewer can override via player quality menu
- **Signed URLs:** for `private` and `logged_in` videos, the API issues time-limited signed MinIO URLs (1-hour expiry). Public videos use permanent public URLs.
- **CORS:** MinIO is configured to allow requests from `BASE_URL` only

---

## Storage Layout

All persistent video data lives in MinIO. The bucket structure:

```
play-raw/
  [videoId]/
    original.[ext]           ← source file, retained post-transcode

play-videos/
  [videoId]/
    master.m3u8              ← HLS master playlist
    1080p/
      index.m3u8
      segment-000.m4s
      segment-001.m4s
      ...
    720p/
      index.m3u8
      ...
    480p/
      ...
    360p/
      ...
    captions/
      [lang].srt             ← Whisper output (v0.3+)

play-thumbs/
  [videoId]/
    thumb-0.jpg              ← 5 candidate thumbnails
    thumb-1.jpg
    thumb-2.jpg
    thumb-3.jpg
    thumb-4.jpg

play-assets/
  logo.png                   ← Instance logo (set in admin)
  favicon.png
```

---

© Benjamin Weber · ITSWEBER — [play.itsweber.net](https://play.itsweber.net) · [GitHub](https://github.com/ITSWEBER-OFFICIAL/itsweber-play)
