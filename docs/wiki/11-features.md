# Features Overview

> 🇩🇪 [Deutsche Version](de/11-features.md)

---

## Core Capabilities

ITSWEBER Play is a self-hosted video platform built for small to medium communities. It provides a full creator workflow (upload, transcode, publish), a viewer experience comparable to mainstream platforms (HLS player, comments, reactions, subscriptions), and a powerful live theming system that makes it trivially easy to brand the instance without touching code.

The platform ships as a single container — no orchestration required — and is designed to run on a NAS or homelab server alongside other services.

---

## Feature Status

**Legend:** ✅ Available · 🚧 In Progress · ⬜ Planned · ❌ Not planned

### Video

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Direct upload (browser drag & drop) | ✅ | v0.1 | |
| FFmpeg HLS transcoding | ✅ | v0.1 | 480p + 720p; 1080p when source allows |
| HLS.js player + Safari native HLS | ✅ | v0.1 | |
| 4 quality levels (360p / 480p / 720p / 1080p) | ✅ | v0.1 | Levels present depending on source resolution |
| 5 thumbnail candidates + picker | ✅ | v0.2 | Extracted at 10/30/50/70/90 % of duration |
| Custom thumbnail upload | ⬜ | v0.3 | |
| Video chapters | ✅ | v0.2 | |
| Tags | ✅ | v0.2 | |
| Manual caption upload | ⬜ | v0.3 | |
| Auto-captions (Whisper) | ⬜ | v1.0 | |
| Resumable uploads (tus.io) | ⬜ | v0.3 | |
| View tracking (session-deduplicated) | ✅ | v0.2 | |
| Video format classification (LONG / SHORT) | ✅ | v0.2 | |

### Import

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| yt-dlp external import | ✅ | v0.2 | YouTube, Vimeo, and any yt-dlp-supported source |
| Default visibility: private after import | ✅ | v0.2 | Copyright-safe default |

### Visibility

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Public | ✅ | v0.1 | |
| Unlisted (link-only) | ✅ | v0.1 | |
| Logged-in only | ✅ | v0.1 | |
| Private (creator only) | ✅ | v0.1 | |

### Channels

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Multi-creator channels | ✅ | v0.1 | One default channel per user on registration |
| Channel pages | ✅ | v0.2 | |
| Channel avatars | ✅ | v0.2 | |
| Channel banners | ⬜ | v0.3 | |
| Channel directory `/channels` | ✅ | v0.2 | |

### Playlists

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Ordered playlists | ⬜ | v0.3 | |
| Drag-reorder | ⬜ | v0.3 | |

### Shorts

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Shorts grid `/shorts` | ✅ | v0.2 | Vertical short-form videos |
| Vertical swipe feed (full-screen, loop) | ⬜ | v0.3 | |

### Search

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Title / tag / description search | ✅ | v0.2 | |
| Postgres full-text search indexes | ⬜ | v0.3 | |
| Meilisearch integration | ⬜ | Backlog | |

### Auth

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Email + password | ✅ | v0.1 | Better Auth |
| Session cookies (HTTP-only, SameSite=Lax) | ✅ | v0.1 | |
| Admin bootstrap via `INITIAL_ADMIN_EMAIL` | ✅ | v0.1 | |
| Email verification | ⬜ | v1.0 | |
| Password reset | ⬜ | v1.0 | |
| OIDC (Authentik, Keycloak) | ⬜ | v1.0 | |
| Passkeys (WebAuthn) | ⬜ | v1.0 | |

### Roles

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Admin | ✅ | v0.1 | Full platform access |
| Moderator | ✅ | v0.1 | Moderation queue, takedowns |
| Creator | ✅ | v0.1 | Upload, studio, own videos |
| Viewer | ✅ | v0.1 | Watch, comment, react, subscribe |

### Community

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Threaded comments (2 levels) | ✅ | v0.2 | |
| Likes / reactions | ✅ | v0.2 | |
| Channel subscriptions | ✅ | v0.2 | |
| Report flow (7 reasons) | ✅ | v0.2 | |
| In-app notifications (header bell) | ✅ | v0.2 | |
| New upload notifications to subscribers | ✅ | v0.2 | |
| Comment reply notifications | ✅ | v0.2 | |
| Watch later + history | ⬜ | v0.3 | |
| Email notifications | ⬜ | v1.0 | |

### Theming

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| 6-layer token system | ✅ | v0.1 | Primitive → Semantic → Component → Preset → Custom CSS → Block Composer |
| Admin live editor (color picker + sliders) | ✅ | v0.2 | |
| Preset switch (dark / light / high-contrast / retro) | ✅ | v0.2 | |
| Preset export / import (JSON) | ✅ | v0.2 | |
| Custom CSS sandbox + revisions | ✅ | v0.2 | |
| Logo upload + logo filter (10 presets) | ✅ | v0.2 | |
| SSE live sync (cross-tab) | ✅ | v0.2 | |
| Layout block editor (drag-reorder, hero picker) | ✅ | v0.3 | |
| Theme marketplace | ❌ | — | Out of scope |

### Admin Panel

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Dashboard (stats, quick actions, audit feed) | ✅ | v0.2 | |
| User management (role, ban) | ✅ | v0.1 | Self-lockout protection |
| Global video management | ✅ | v0.2 | |
| Category management + icon picker | ✅ | v0.2 | |
| Moderation queue + takedown flow | ✅ | v0.2 | |
| System health (DB, queue, env) | ✅ | v0.2 | |
| Audit log | ⬜ | v0.3 | |
| Site settings (name, locale, SEO) | ⬜ | v0.3 | |

### Legal

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| Impressum / Datenschutz / AGB stubs | ✅ | v0.2 | |
| StaticPage CMS (admin Markdown pages) | ⬜ | v0.3 | |
| Cookie consent banner (3-tier) | ⬜ | v0.3 | |
| GDPR data export | ⬜ | v0.3 | |
| GDPR account deletion | ⬜ | v0.3 | |

### Infrastructure

| Feature | Status | Since | Notes |
|---------|:------:|-------|-------|
| All-in-one container (s6-overlay) | ✅ | v0.1 | |
| Single exposed port (3000) | ✅ | v0.1 | Nginx multiplexes internally |
| First-run wizard | ✅ | v0.2 | |
| Auto-migrations on startup | ✅ | v0.1 | Prisma |
| Backup script (pg_dump + MinIO sync) | ✅ | v0.1 | |
| PWA (Progressive Web App) | ⬜ | v1.0 | |
| AI moderation | ⬜ | v1.0 | |
| Prometheus `/metrics` | ⬜ | v1.0 | |
| Sentry error tracking | ⬜ | v1.0 | |

---

## Comparison

| | ITSWEBER Play | PeerTube | MediaCMS |
|---|---|---|---|
| Deployment | Single container, 1 port | Multi-container, complex | Multi-container |
| Theming | Live 6-layer token editor | Limited | Limited |
| HLS transcoding | Built-in (FFmpeg) | Built-in | Built-in |
| Federation (ActivityPub) | Not planned | Yes | No |
| yt-dlp import | Yes | No | No |
| Single-host simplicity | High | Medium | Medium |
| All-in-one Docker image | Yes | No | No |
| Custom branding | Full (tokens + CSS + logo) | Partial | Partial |
| Shorts / vertical video | Yes | No | No |
| Open source license | AGPL-3.0 | AGPL-3.0 | AGPL-3.0 |
