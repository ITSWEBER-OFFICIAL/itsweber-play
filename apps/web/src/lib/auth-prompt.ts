// Hinweis „Konto anlegen / Anmelden“ für Aktionen, die ein Konto brauchen.
// Gleiches Muster wie der Toast-Bus: `requireAccount()` feuert ein
// Window-Event, der site-weite <AuthPrompt> zeigt den Dialog.

export const AUTH_PROMPT_EVENT = "play:auth-prompt";

export interface AuthPromptPayload {
  // Kurzer Satzteil nach „Melde dich an oder leg ein Konto an, um …“
  reason?: string;
}

export function requireAccount(reason?: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<AuthPromptPayload>(AUTH_PROMPT_EVENT, { detail: { reason } }),
  );
}

// Rücksprung nur auf eigene Pfade. Verhindert Open Redirects über
// ?next=https://… oder ?next=//fremde.seite.
export function safeNext(value: string | null | undefined): string {
  if (!value) return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/";
  }
  return value;
}

export function currentPath(): string {
  if (typeof window === "undefined") return "/";
  return window.location.pathname + window.location.search;
}

export function authHref(page: "/login" | "/register", next?: string): string {
  const target = safeNext(next ?? currentPath());
  if (target === "/") return page;
  return `${page}?next=${encodeURIComponent(target)}`;
}
