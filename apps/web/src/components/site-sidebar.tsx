"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { useSidebarExpanded } from "@/lib/sidebar-state";
import { Icon, type IconName } from "@/components/icon";

// Linke Navigation ab Tablet-Breite. Schmal: Icon mit kleiner Beschriftung.
// Breit (Menü-Knopf im Header): Icon und Text nebeneinander, dazu der
// Bereich für angemeldete Nutzer. Auf dem Handy übernimmt der MobileDrawer.

export const MAIN_NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Entdecken", icon: "home" },
  { href: "/shorts", label: "Shorts", icon: "play" },
  { href: "/channels", label: "Kanäle", icon: "users" },
  { href: "/subs", label: "Abos", icon: "bell" },
  { href: "/library", label: "Bibliothek", icon: "list" },
];

// Bereiche mit eigener Seitenleiste oder ohne Seitenrahmen.
const HIDDEN_PREFIXES = ["/studio", "/admin", "/embed", "/setup"];

export function sidebarHiddenFor(pathname: string | null) {
  return HIDDEN_PREFIXES.some((p) => pathname?.startsWith(p));
}

export function isActivePath(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export function SiteSidebar() {
  const pathname = usePathname();
  const expanded = useSidebarExpanded();
  const { data: session } = useSession();
  const user = session?.user as { role?: string } | undefined;

  if (sidebarHiddenFor(pathname)) return null;

  return (
    <aside
      aria-label="Hauptnavigation"
      className={
        "sticky top-[68px] hidden h-[calc(100dvh-68px)] shrink-0 overflow-y-auto border-r border-border bg-background md:block " +
        (expanded ? "w-60" : "w-[76px]")
      }
    >
      <nav className={expanded ? "flex flex-col gap-0.5 p-3" : "flex flex-col gap-1 px-1.5 py-3"}>
        {MAIN_NAV.map((l) => (
          <SidebarLink
            key={l.href}
            {...l}
            active={isActivePath(pathname, l.href)}
            expanded={expanded}
          />
        ))}
      </nav>

      {expanded && user && (
        <nav className="flex flex-col gap-0.5 border-t border-border p-3">
          <p className="px-3 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-dim">
            Du
          </p>
          <SidebarLink
            href="/studio/upload"
            label="Video hochladen"
            icon="upload"
            active={false}
            expanded
          />
          <SidebarLink
            href="/studio"
            label="Studio"
            icon="bar-chart"
            active={false}
            expanded
          />
          {user.role === "ADMIN" && (
            <SidebarLink
              href="/admin"
              label="Admin"
              icon="wrench"
              active={false}
              expanded
            />
          )}
        </nav>
      )}
    </aside>
  );
}

function SidebarLink({
  href,
  label,
  icon,
  active,
  expanded,
}: {
  href: string;
  label: string;
  icon: IconName;
  active: boolean;
  expanded: boolean;
}) {
  if (expanded) {
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={
          "flex items-center gap-4 rounded-lg px-3 py-2.5 text-sm font-medium transition " +
          (active
            ? "bg-brand/10 text-brand"
            : "text-foreground hover:bg-surface")
        }
      >
        <Icon name={icon} size={20} />
        {label}
      </Link>
    );
  }
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={
        "flex flex-col items-center gap-1.5 rounded-lg px-1 py-3 text-[10.5px] font-medium transition " +
        (active ? "bg-brand/10 text-brand" : "text-muted hover:bg-surface hover:text-foreground")
      }
    >
      <Icon name={icon} size={22} />
      <span className="max-w-full truncate">{label}</span>
    </Link>
  );
}
