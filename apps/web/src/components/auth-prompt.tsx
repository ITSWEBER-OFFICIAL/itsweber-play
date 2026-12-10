"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import {
  AUTH_PROMPT_EVENT,
  authHref,
  type AuthPromptPayload,
} from "@/lib/auth-prompt";

// Beide Wege nebeneinander, mit Rücksprung auf die aktuelle Seite. Die
// Links entstehen erst im Browser, weil der Server die Query nicht kennt.
function useAuthHrefs(): { register: string; login: string } {
  const [hrefs, setHrefs] = useState({ register: "/register", login: "/login" });
  useEffect(() => {
    setHrefs({ register: authHref("/register"), login: authHref("/login") });
  }, []);
  return hrefs;
}

export function AuthLinks({
  onNavigate,
  className = "",
}: {
  onNavigate?: () => void;
  className?: string;
}) {
  const hrefs = useAuthHrefs();
  return (
    <div className={"flex flex-col gap-2 sm:flex-row " + className}>
      <Link
        href={hrefs.register}
        onClick={onNavigate}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-semibold text-neutral-900 transition hover:bg-brand-hover"
      >
        <Icon name="user-plus" size={16} />
        Konto anlegen
      </Link>
      <Link
        href={hrefs.login}
        onClick={onNavigate}
        className="inline-flex flex-1 items-center justify-center gap-2 rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-surface-raised"
      >
        <Icon name="log-in" size={16} />
        Anmelden
      </Link>
    </div>
  );
}

// Inline-Variante für Stellen, an denen sonst ein Formular stünde
// (Kommentare, Studio, Shorts-Sheets).
export function AuthNotice({
  reason,
  onNavigate,
}: {
  reason: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface-raised p-4 text-sm">
      <p className="mb-3 text-muted">
        Mit einem kostenlosen Konto kannst du {reason}.
      </p>
      <AuthLinks onNavigate={onNavigate} />
    </div>
  );
}

export function AuthPrompt() {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | undefined>();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPrompt = (ev: Event) => {
      setReason((ev as CustomEvent<AuthPromptPayload>).detail?.reason);
      setOpen(true);
    };
    window.addEventListener(AUTH_PROMPT_EVENT, onPrompt);
    return () => window.removeEventListener(AUTH_PROMPT_EVENT, onPrompt);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    panelRef.current?.querySelector<HTMLElement>("a,button")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-end justify-center bg-black/60 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-prompt-title"
        className="w-full max-w-sm rounded-xl border border-border bg-surface p-5 shadow-[var(--shadow-lg)]"
      >
        <div className="mb-3 flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand/15 text-brand">
            <Icon name="user" size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="auth-prompt-title" className="text-base font-semibold">
              Dafür brauchst du ein Konto
            </h2>
            <p className="mt-1 text-sm text-muted">
              Melde dich an oder leg kostenlos ein Konto an
              {reason ? `, um ${reason}` : ""}. Danach geht es hier weiter.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Schließen"
            className="shrink-0 rounded p-1 text-dim hover:text-foreground"
          >
            <Icon name="x" size={16} />
          </button>
        </div>
        <AuthLinks onNavigate={() => setOpen(false)} />
      </div>
    </div>
  );
}
