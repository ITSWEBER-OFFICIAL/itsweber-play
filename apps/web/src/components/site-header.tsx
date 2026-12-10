"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useSession, signOut } from "@/lib/auth-client";
import { NotificationBell } from "@/components/notification-bell";
import { InboxBell } from "@/components/inbox-bell";
import { CreateButton } from "@/components/create-button";
import { MobileDrawer } from "@/components/mobile-drawer";
import { Icon } from "@/components/icon";
import { sidebarHiddenFor } from "@/components/site-sidebar";
import { toggleSidebar } from "@/lib/sidebar-state";

// Fallback aufs ITSWEBER-Default-Logo, solange kein Admin-Upload vorliegt.
// Per SSE-„theme:applied" wird der State live auf eine MinIO-Asset-URL getauscht.
const DEFAULT_LOGO_URL =
  "https://itsweber.de/uploads/media/logos/media_d5e82b218f8b98cd.png";

export function SiteHeader({
  initialLogoUrl,
}: {
  initialLogoUrl?: string | null;
}) {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  // Handy: Suche klappt über die ganze Headerbreite auf.
  const [mobileSearch, setMobileSearch] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const mobileSearchRef = useRef<HTMLInputElement>(null);
  const hasSidebar = !sidebarHiddenFor(pathname);

  // Taste „/“ springt in die Suche (ohne sichtbaren Hinweis im Feld).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (mobileSearch) mobileSearchRef.current?.focus();
  }, [mobileSearch]);

  useEffect(() => {
    setMobileSearch(false);
  }, [pathname]);

  function submitSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const q = (
      (e.currentTarget.elements.namedItem("q") as HTMLInputElement)?.value ?? ""
    ).trim();
    if (q.length === 0) return;
    setMobileSearch(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  function onMenuClick() {
    // Ab Tablet-Breite steuert der Knopf die Seitenleiste, darunter den Drawer.
    if (hasSidebar && window.matchMedia("(min-width: 768px)").matches) {
      toggleSidebar();
    } else {
      setDrawerOpen(true);
    }
  }

  // SSR-Wert als Seed; bei SSE-Theme-Changes swappen wir das src ohne Reload.
  const [logoUrl, setLogoUrl] = useState<string>(
    initialLogoUrl || DEFAULT_LOGO_URL,
  );
  useEffect(() => {
    const onApplied = (ev: Event) => {
      const detail = (ev as CustomEvent<{ logoUrl?: string | null }>).detail;
      setLogoUrl(detail?.logoUrl || DEFAULT_LOGO_URL);
    };
    window.addEventListener("theme:applied", onApplied);
    return () => window.removeEventListener("theme:applied", onApplied);
  }, []);

  async function handleSignOut() {
    await signOut();
    router.refresh();
  }

  const user = session?.user as
    | { handle?: string; role?: string; name?: string }
    | undefined;
  const avatarChar = (user?.handle?.[0] ?? user?.name?.[0] ?? "?").toUpperCase();

  return (
    <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md saturate-[1.5]">
      {mobileSearch && (
        <form
          role="search"
          onSubmit={submitSearch}
          className="absolute inset-0 z-10 flex h-[68px] items-center gap-2 bg-background px-2 md:hidden"
        >
          <button
            type="button"
            onClick={() => setMobileSearch(false)}
            aria-label="Suche schließen"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-foreground transition hover:bg-surface"
          >
            <Icon name="chevron-left" size={22} />
          </button>
          <SearchField inputRef={mobileSearchRef} />
        </form>
      )}

      <div className="flex h-[68px] items-center gap-2 px-2 sm:gap-4 sm:px-4">
        {/* Menü: Handy öffnet den Drawer, ab Tablet die Seitenleiste */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Menü öffnen"
          className={
            "grid h-10 w-10 shrink-0 place-items-center rounded-full text-foreground transition hover:bg-surface" +
            (hasSidebar ? "" : " md:hidden")
          }
        >
          <Icon name="menu" size={22} />
        </button>

        {/* Brand */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 md:gap-2.5"
          aria-label="ITSWEBER Play Startseite"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl}
            alt="ITSWEBER"
            className="h-8 w-8 [filter:var(--logo-filter)] transition-[filter] sm:h-9 sm:w-9"
          />
          <span className="whitespace-nowrap bg-gradient-to-r from-foreground to-brand bg-clip-text text-[16px] font-bold tracking-tight text-transparent sm:text-[19px]">
            ITSWEBER Play
            <sup className="mono ml-1 hidden align-super text-[9px] font-medium text-brand sm:inline sm:text-[10px]">
              BETA
            </sup>
          </span>
        </Link>

        {/* Suche (ab Tablet), mittig und breit */}
        <form
          role="search"
          onSubmit={submitSearch}
          className="mx-auto hidden min-w-0 max-w-[680px] flex-1 px-2 md:flex lg:px-6"
        >
          <SearchField inputRef={searchRef} />
        </form>

        {/* Actions — Mobile zeigt nur Bells + Avatar, Rest im Drawer */}
        <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2 md:ml-0">
          <button
            type="button"
            onClick={() => setMobileSearch(true)}
            aria-label="Suche öffnen"
            className="grid h-10 w-10 place-items-center rounded-full text-foreground transition hover:bg-surface md:hidden"
          >
            <Icon name="search" size={20} />
          </button>
          {isPending ? (
            <span className="text-sm text-muted">…</span>
          ) : session ? (
            <>
              <div className="hidden md:block">
                <CreateButton />
              </div>
              <Link
                href="/studio"
                className="hidden rounded-md px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface hover:text-foreground md:inline-flex"
              >
                Studio
              </Link>
              {user?.role === "ADMIN" && (
                <Link
                  href="/admin"
                  className="hidden rounded-md px-3 py-2 text-sm font-medium text-muted transition hover:bg-surface hover:text-foreground lg:inline-flex"
                >
                  Admin
                </Link>
              )}
              <InboxBell />
              <NotificationBell />
              <button
                type="button"
                onClick={handleSignOut}
                title="Abmelden"
                className="hidden rounded-md border border-border-strong px-3 py-2 text-sm font-medium text-muted transition hover:border-muted hover:text-foreground md:inline-flex"
              >
                Abmelden
              </button>
              <div
                className="grid h-9 w-9 place-items-center rounded-full border border-border-strong bg-gradient-to-br from-teal-500 to-teal-700 text-sm font-bold text-neutral-900"
                title={`@${user?.handle ?? user?.name ?? "?"}`}
              >
                {avatarChar}
              </div>
            </>
          ) : (
            <>
              <div className="hidden md:block">
                <CreateButton />
              </div>
              <Link
                href="/login"
                className="hidden rounded-md border border-border-strong px-4 py-2 text-sm font-medium transition hover:bg-surface md:inline-flex"
              >
                Anmelden
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-brand px-3 py-2 text-sm font-medium text-neutral-900 transition hover:bg-brand-hover [box-shadow:var(--shadow-glow)] sm:px-4"
              >
                Registrieren
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Mobile-Drawer */}
      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        user={user}
        logoUrl={logoUrl}
      />
    </nav>
  );
}

// Suchfeld mit Knopf rechts, gleiche Optik auf Desktop und Handy.
function SearchField({
  inputRef,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="flex h-10 min-w-0 flex-1 overflow-hidden rounded-full border border-border bg-surface transition focus-within:border-brand focus-within:[box-shadow:0_0_0_3px_color-mix(in_srgb,var(--color-brand)_18%,transparent)]">
      <input
        ref={inputRef}
        name="q"
        type="search"
        placeholder="Suchen"
        aria-label="Videos, Kanäle und Tags durchsuchen"
        enterKeyHint="search"
        className="min-w-0 flex-1 bg-transparent pl-5 pr-3 text-[15px] text-foreground outline-none placeholder:text-dim"
      />
      <button
        type="submit"
        aria-label="Suchen"
        className="grid w-14 shrink-0 place-items-center border-l border-border bg-surface-raised text-muted transition hover:text-foreground"
      >
        <Icon name="search" size={18} />
      </button>
    </div>
  );
}
