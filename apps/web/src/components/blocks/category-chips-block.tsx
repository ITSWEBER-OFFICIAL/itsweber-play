"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { trpc } from "@/lib/trpc";
import { Icon, type IconName } from "@/components/icon";

interface ChipsConfig {
  // Legacy (strings) — wird nicht mehr gerendert. Ohne Kategorien in der DB
  // blenden wir die Leiste aus, statt Chips ohne Ziel wie Buttons anzuzeigen.
  items?: string[];
}

// Rendert die Kategorien aus der DB (sortiert nach `order`). Jeder Chip führt
// auf `/category/<slug>`, der Chip der aktuellen Seite ist hervorgehoben.

export function CategoryChipsBlock(_props: { config: ChipsConfig }) {
  const categories = trpc.category.list.useQuery();
  const pathname = usePathname();

  if (!categories.data || categories.data.length === 0) return null;

  const activeSlug = pathname?.startsWith("/category/")
    ? pathname.slice("/category/".length).split("/")[0]
    : null;

  return (
    <div className="chips-scroll flex gap-2 overflow-x-auto py-2">
      <Link
        href="/"
        aria-current={activeSlug ? undefined : "page"}
        className={
          "whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition " +
          (activeSlug
            ? "border border-border bg-surface text-muted hover:border-border-strong hover:bg-surface-raised hover:text-foreground"
            : "bg-foreground text-background")
        }
      >
        Alle
      </Link>
      {categories.data.map((c) => {
        const active = c.slug === activeSlug;
        return (
          <Link
            key={c.slug}
            href={`/category/${c.slug}`}
            aria-current={active ? "page" : undefined}
            className={
              "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition " +
              (active
                ? "bg-foreground text-background"
                : "border border-border bg-surface text-muted hover:border-border-strong hover:bg-surface-raised hover:text-foreground")
            }
          >
            {c.icon && <Icon name={c.icon as IconName} size={14} />}
            {c.name}
          </Link>
        );
      })}
    </div>
  );
}
