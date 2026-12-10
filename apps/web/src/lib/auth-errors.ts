// Better-Auth liefert englische Meldungen und Codes. Nutzer sollen nur
// verständliche deutsche Texte sehen, nie rohe Fehlerobjekte.

type AuthError = { code?: string; message?: string; status?: number } | null | undefined;

const BY_CODE: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD:
    "E-Mail oder Passwort stimmt nicht. Noch kein Konto? Dann bitte zuerst registrieren.",
  INVALID_EMAIL: "Bitte eine gültige E-Mail-Adresse eingeben.",
  INVALID_PASSWORD: "Das Passwort stimmt nicht.",
  PASSWORD_TOO_SHORT: "Das Passwort braucht mindestens 10 Zeichen.",
  PASSWORD_TOO_LONG: "Das Passwort ist zu lang.",
  USER_ALREADY_EXISTS:
    "Zu dieser E-Mail gibt es schon ein Konto. Bitte anmelden oder das Passwort zurücksetzen.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL:
    "Zu dieser E-Mail gibt es schon ein Konto. Bitte anmelden oder das Passwort zurücksetzen.",
  FAILED_TO_CREATE_USER:
    "Das Konto konnte nicht angelegt werden. Bitte die Angaben prüfen und es erneut versuchen.",
  HANDLE_TAKEN: "Dieser Handle ist schon vergeben. Bitte einen anderen wählen.",
  HANDLE_INVALID:
    "Der Handle braucht 3 bis 30 Zeichen: Kleinbuchstaben, Ziffern, - oder _.",
  REGISTRATION_CLOSED: "Die Registrierung ist im Moment geschlossen.",
  INVITE_REQUIRED: "Die Registrierung ist im Moment nur mit Einladung möglich.",
  EMAIL_NOT_VERIFIED: "Bitte zuerst die E-Mail-Adresse bestätigen.",
  INVALID_TOKEN: "Der Link ist ungültig oder abgelaufen. Bitte einen neuen anfordern.",
  TOKEN_EXPIRED: "Der Link ist abgelaufen. Bitte einen neuen anfordern.",
  USER_NOT_FOUND: "Zu dieser E-Mail gibt es kein Konto.",
  ACCOUNT_BANNED: "Dieses Konto ist gesperrt.",
};

export function authErrorText(err: AuthError, fallback: string): string {
  if (!err) return fallback;
  if (err.status === 429) {
    return "Zu viele Versuche. Bitte eine Minute warten und es dann erneut versuchen.";
  }
  if (err.code && BY_CODE[err.code]) return BY_CODE[err.code]!;
  return fallback;
}
