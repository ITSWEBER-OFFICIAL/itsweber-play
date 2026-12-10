"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { VideoCard, type VideoCardData } from "@/components/video-card";
import { Icon } from "@/components/icon";

// Gemeinsame Bausteine für /library/history und /library/watch-later.

// Zeigt den Inhalt nur für Angemeldete, sonst Hinweis mit Login/Registrieren.
export function LibraryGate({
  title,
  hint,
  children,
}: {
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  const { data: session, isPending } = useSession();
  if (isPending) {
    return <main className="p-10 text-muted">Lädt …</main>;
  }
  if (!session) {
    return (
      <main className="mx-auto max-w-md space-y-4 px-6 py-16 text-center">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted">{hint}</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/login"
            className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-neutral-900 transition hover:bg-brand-hover"
          >
            Anmelden
          </Link>
          <Link
            href="/register"
            className="rounded-md border border-border-strong px-4 py-2 text-sm font-medium transition hover:bg-surface-raised"
          >
            Registrieren
          </Link>
        </div>
      </main>
    );
  }
  return <>{children}</>;
}

export function LibraryListView({
  title,
  subtitle,
  items,
  loading,
  errorMessage,
  empty,
  hasMore,
  loadingMore,
  onLoadMore,
  headerAction,
  onRemove,
  removeLabel = "Entfernen",
  removing,
}: {
  title: string;
  subtitle: string;
  items: VideoCardData[];
  loading: boolean;
  errorMessage?: string;
  empty: string;
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  headerAction?: React.ReactNode;
  onRemove?: (videoId: string) => void;
  removeLabel?: string;
  removing?: boolean;
}) {
  return (
    <main className="mx-auto max-w-[1440px] px-6 py-8 md:px-8">
      <Link
        href="/library"
        className="mb-2 inline-flex items-center gap-1 text-xs text-dim hover:text-foreground"
      >
        <Icon name="chevron-left" size={12} />
        Zurück zur Bibliothek
      </Link>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.02em]">
            {title}
          </h1>
          <p className="mt-1 text-sm text-muted">{subtitle}</p>
        </div>
        {headerAction}
      </header>

      {loading ? (
        <p className="text-sm text-muted">Lädt …</p>
      ) : errorMessage ? (
        <p className="text-sm text-danger">{errorMessage}</p>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface/40 p-10 text-center">
          <p className="text-sm text-muted">{empty}</p>
        </div>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((v) => (
              <li key={v.id} className="relative">
                <VideoCard video={v} />
                {onRemove && (
                  <button
                    type="button"
                    onClick={() => onRemove(v.id)}
                    disabled={removing}
                    aria-label={removeLabel}
                    title={removeLabel}
                    className="absolute right-2 top-2 z-10 rounded-md bg-black/75 p-1.5 text-white backdrop-blur transition hover:bg-danger disabled:opacity-50"
                  >
                    <Icon name="trash" size={14} />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {hasMore && (
            <div className="mt-8 text-center">
              <button
                type="button"
                onClick={onLoadMore}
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
