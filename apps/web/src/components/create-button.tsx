"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { Icon } from "@/components/icon";
import { requireAccount } from "@/lib/auth-prompt";

const CLASS =
  "inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-2 text-sm font-semibold text-neutral-900 transition hover:bg-brand-hover [box-shadow:var(--shadow-glow)]";

export function CreateButton() {
  const { data: session, isPending } = useSession();
  if (isPending) return null;
  // Gäste sehen den Button auch, bekommen aber den Konto-Hinweis.
  if (!session) {
    return (
      <button
        type="button"
        onClick={() => requireAccount("eigene Videos hochzuladen")}
        className={CLASS}
      >
        <Icon name="plus" size={15} />
        Erstellen
      </button>
    );
  }
  return (
    <Link
      href="/studio/new"
      className={CLASS}
    >
      <Icon name="plus" size={15} />
      Erstellen
    </Link>
  );
}
