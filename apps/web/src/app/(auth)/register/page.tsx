"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authHref, safeNext } from "@/lib/auth-prompt";
import { signUp } from "@/lib/auth-client";
import { authErrorText } from "@/lib/auth-errors";

// Aus dem Anzeigenamen einen gültigen Handle ableiten (Umlaute ersetzen,
// alles außer a-z, 0-9, - und _ entfernen).
function suggestHandle(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30);
}

function cleanHandle(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 30);
}

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [handle, setHandle] = useState("");
  const [handleTouched, setHandleTouched] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setSubmitting] = useState(false);
  // Rücksprung aus dem Konto-Hinweis (?next=…). Ohne useSearchParams, damit
  // die Seite keine Suspense-Grenze braucht.
  const [next, setNext] = useState("/");
  useEffect(() => {
    setNext(safeNext(new URLSearchParams(window.location.search).get("next")));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!/^[a-z0-9_-]{3,30}$/.test(handle)) {
      setError("Der Handle braucht 3 bis 30 Zeichen: Kleinbuchstaben, Ziffern, - oder _.");
      return;
    }
    if (!displayName.trim()) {
      setError("Bitte einen Anzeigenamen eingeben.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Bitte eine gültige E-Mail-Adresse eingeben.");
      return;
    }
    if (password.length < 10) {
      setError("Das Passwort braucht mindestens 10 Zeichen.");
      return;
    }
    setSubmitting(true);
    const { error: err } = await signUp.email({
      email,
      password,
      name: displayName,
      handle,
    });
    setSubmitting(false);
    if (err) {
      setError(authErrorText(err, "Registrierung fehlgeschlagen. Bitte erneut versuchen."));
      return;
    }
    router.push(next);
    router.refresh();
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-6 py-16">
      <header className="space-y-1 text-center">
        <h1 className="text-2xl font-semibold">Account erstellen</h1>
        <p className="text-sm text-muted">
          Schon dabei?{" "}
          <Link href={authHref("/login", next)} className="text-brand hover:underline">
            Anmelden
          </Link>
        </p>
      </header>

      {/* noValidate: eigene deutsche Meldungen statt der Browser-Tooltips,
          die auf Handys oft kaum sichtbar sind. */}
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-wider text-muted">
            Anzeigename
          </span>
          <input
            type="text"
            required
            value={displayName}
            autoComplete="name"
            onChange={(e) => {
              setDisplayName(e.target.value);
              if (!handleTouched) setHandle(suggestHandle(e.target.value));
            }}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-wider text-muted">
            Handle (Adresse deines Kanals)
          </span>
          <input
            type="text"
            required
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby="handle-hint"
            value={handle}
            onChange={(e) => {
              setHandleTouched(true);
              setHandle(cleanHandle(e.target.value));
            }}
            placeholder="z.B. mein-kanal"
            className="w-full rounded-md border border-border bg-surface px-3 py-2 font-mono text-foreground outline-none focus:border-brand"
          />
        </label>

        <p id="handle-hint" className="-mt-3 text-xs text-muted">
          3 bis 30 Zeichen, nur Kleinbuchstaben, Ziffern, - und _. Wird aus dem Namen vorgeschlagen.
        </p>

        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-wider text-muted">E-Mail</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand"
          />
        </label>

        <label className="block space-y-1">
          <span className="text-xs uppercase tracking-wider text-muted">
            Passwort (min. 10 Zeichen)
          </span>
          <input
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-border bg-surface px-3 py-2 text-foreground outline-none focus:border-brand"
          />
        </label>

        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-md bg-brand px-4 py-2 font-medium text-neutral-900 transition hover:bg-brand-hover disabled:opacity-60"
        >
          {isSubmitting ? "…" : "Account erstellen"}
        </button>
      </form>
    </main>
  );
}
