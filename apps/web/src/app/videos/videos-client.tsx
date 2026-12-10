"use client";

import { useState } from "react";
import Link from "next/link";
import { trpc } from "@/lib/trpc";
import { VideoCard, type VideoCardData } from "@/components/video-card";
import { toast } from "@/lib/toast";

const PAGE_SIZE = 24;

const SORTS = [
  { id: "latest", label: "Neueste", href: "/videos" },
  { id: "popular", label: "Beliebteste", href: "/videos?sort=popular" },
] as const;

export function VideosClient({ sort }: { sort: "latest" | "popular" }) {
  // key setzt die Paginierung zurück, sobald die Sortierung wechselt.
  return <VideoList key={sort} sort={sort} />;
}

function VideoList({ sort }: { sort: "latest" | "popular" }) {
  const utils = trpc.useUtils();
  const first = trpc.video.list.useQuery({
    limit: PAGE_SIZE,
    format: "LONG",
    sort,
  });
  const [more, setMore] = useState<VideoCardData[]>([]);
  const [exhausted, setExhausted] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  const firstItems = (first.data ?? []) as VideoCardData[];
  const items = [...firstItems, ...more];
  const hasMore = !exhausted && firstItems.length === PAGE_SIZE;

  async function loadMore() {
    const last = items[items.length - 1];
    if (!last) return;
    setLoadingMore(true);
    try {
      const next = (await utils.video.list.fetch({
        limit: PAGE_SIZE,
        format: "LONG",
        sort,
        cursor: last.id,
      })) as VideoCardData[];
      setMore((m) => [...m, ...next]);
      if (next.length < PAGE_SIZE) setExhausted(true);
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Videos konnten nicht geladen werden.",
      );
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 md:px-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em]">
            Alle Videos
          </h1>
          <p className="mt-1 text-sm text-muted">
            Alle öffentlichen Videos der Plattform.
          </p>
        </div>
        <nav className="flex gap-1.5" aria-label="Sortierung">
          {SORTS.map((s) => (
            <Link
              key={s.id}
              href={s.href}
              aria-current={s.id === sort ? "page" : undefined}
              className={
                "rounded-full border px-3.5 py-1.5 text-sm transition " +
                (s.id === sort
                  ? "border-brand bg-brand/15 text-brand"
                  : "border-border text-muted hover:text-foreground")
              }
            >
              {s.label}
            </Link>
          ))}
        </nav>
      </header>

      {first.isPending ? (
        <p className="text-sm text-muted">Lädt …</p>
      ) : first.error ? (
        <p className="text-sm text-danger">{first.error.message}</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface/40 p-12 text-center">
          <p className="text-muted">Noch keine Videos vorhanden.</p>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((v) => (
              <li key={v.id}>
                <VideoCard video={v} />
              </li>
            ))}
          </ul>
          {hasMore && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loadingMore}
                className="rounded-md border border-border-strong px-5 py-2 text-sm font-medium transition hover:bg-surface-raised disabled:opacity-50"
              >
                {loadingMore ? "Lädt …" : "Mehr laden"}
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
