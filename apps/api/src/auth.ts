import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@play/db";
import { sendMail } from "./email/send.js";

// Env-Inputs werden am Bootstrap gecheckt — hier kein Fallback auf Dummy,
// sonst produziert Dev einen „läuft, aber Cookies sind kaputt"-Pfad.
const AUTH_SECRET = process.env.AUTH_SECRET;
if (!AUTH_SECRET) {
  throw new Error("AUTH_SECRET fehlt — in .env setzen (64-char hex).");
}

const API_URL = process.env.API_URL ?? "http://localhost:4000";
const PUBLIC_URL = process.env.PUBLIC_URL ?? "http://localhost:3000";
const INITIAL_ADMIN_EMAIL = process.env.INITIAL_ADMIN_EMAIL;

// Muss mit dem Muster im Registrierungsformular übereinstimmen.
const HANDLE_PATTERN = /^[a-z0-9_-]{3,30}$/;
// Handles, die als Kanal-Slug mit App-Routen oder Rollen verwechselt werden.
const RESERVED_HANDLES = new Set([
  "admin", "administrator", "api", "auth", "login", "logout", "register",
  "settings", "studio", "support", "system", "root", "moderator", "help",
  "play", "itsweber", "null", "undefined",
]);

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: AUTH_SECRET,
  baseURL: API_URL,

  // apps/web läuft auf einem anderen Origin als die API — ohne diese Liste
  // lehnt Better-Auth Cross-Origin-Sign-In-Requests mit 403 ab.
  trustedOrigins: [PUBLIC_URL],

  emailAndPassword: {
    enabled: true,
    // v0.3: kein Zwang zur E-Mail-Verifikation — der Invite-Mode kommt noch.
    // Verify-Link geht aber bereits raus (siehe emailVerification unten).
    requireEmailVerification: false,
    minPasswordLength: 10,
    sendResetPassword: async ({ user, url }) => {
      const typed = user as { email: string; name?: string | null };
      // Better-Auth baut standardmäßig auf die baseURL der API. Wir leiten
      // stattdessen auf /auth/reset-password im Frontend, damit der User
      // sein neues Passwort dort eingibt.
      const token = new URL(url).searchParams.get("token") ?? "";
      const frontendUrl = `${PUBLIC_URL}/auth/reset-password?token=${encodeURIComponent(token)}`;
      await sendMail({
        to: typed.email,
        template: "password-reset",
        vars: {
          displayName: typed.name ?? typed.email.split("@")[0] ?? "dort",
          resetUrl: frontendUrl,
        },
      });
    },
  },

  emailVerification: {
    // Nicht zwingend (requireEmailVerification bleibt false) — aber der Link
    // geht trotzdem raus, sodass User sich freiwillig verifizieren können.
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      const typed = user as { email: string; name?: string | null };
      const token = new URL(url).searchParams.get("token") ?? "";
      const frontendUrl = `${PUBLIC_URL}/auth/verify-email?token=${encodeURIComponent(token)}`;
      await sendMail({
        to: typed.email,
        template: "email-verify",
        vars: {
          displayName: typed.name ?? typed.email.split("@")[0] ?? "dort",
          verifyUrl: frontendUrl,
        },
      });
    },
  },

  // Feldmapping: unsere Prisma-Spalten heißen displayName/avatarUrl,
  // Better Auth adressiert sie intern als name/image.
  user: {
    fields: {
      name: "displayName",
      image: "avatarUrl",
    },
    additionalFields: {
      handle: { type: "string", required: true },
      // input: false — sonst nimmt Better Auth die Felder aus dem Request-Body
      // von sign-up und update-user an, und jeder könnte sich selbst zum
      // ADMIN machen oder die eigene Sperre aufheben.
      role: { type: "string", defaultValue: "CREATOR", input: false },
      banned: { type: "boolean", defaultValue: false, input: false },
    },
  },

  advanced: {
    cookiePrefix: "play",
    // baseURL ist die interne HTTP-Adresse der API. Better Auth würde daraus
    // Cookies ohne Secure-Flag ableiten — maßgeblich ist aber die öffentliche URL.
    useSecureCookies: PUBLIC_URL.startsWith("https://"),
  },

  // Post-Registration-Hook:
  //  0) RegistrationMode prüfen (CLOSED/INVITE blockieren neue Sign-ups)
  //  1) wenn die erste registrierte E-Mail == INITIAL_ADMIN_EMAIL → role=ADMIN
  //  2) jedem User wird ein Default-Channel (slug = handle) angelegt
  databaseHooks: {
    // Gesperrte (und gelöschte, die intern ebenfalls banned=true tragen)
    // bekommen keine neue Session. setBan löscht bestehende Sessions.
    session: {
      create: {
        before: async (session) => {
          const typed = session as unknown as { userId: string };
          const owner = await prisma.user.findUnique({
            where: { id: typed.userId },
            select: { banned: true },
          });
          if (owner?.banned) {
            throw new APIError("FORBIDDEN", {
              message: "Dieses Konto ist gesperrt.",
              code: "ACCOUNT_BANNED",
            });
          }
        },
      },
    },
    user: {
      // Handle (= Kanal-Slug) ist nach der Registrierung fest. update-user
      // würde ihn sonst ungeprüft überschreiben (Sonderzeichen, Dubletten).
      // role/banned zusätzlich hier sperren, falls input:false umgangen wird.
      update: {
        // Better Auth mischt die Rückgabe mit den Originaldaten, Entfernen
        // reicht daher nicht: solche Änderungen werden abgelehnt.
        before: async (data) => {
          const d = data as Record<string, unknown>;
          if ("handle" in d || "role" in d || "banned" in d) {
            throw new APIError("BAD_REQUEST", {
              message: "Dieses Feld lässt sich hier nicht ändern.",
              code: "FIELD_NOT_EDITABLE",
            });
          }
          return { data };
        },
      },
      create: {
        before: async (user) => {
          const typed = user as unknown as { email: string; handle?: string };
          // Handle vor dem Insert prüfen: sonst endet ein doppelter Handle
          // als generisches FAILED_TO_CREATE_USER, und ein Handle, der schon
          // als Kanal-Slug existiert, lässt den after-Hook scheitern
          // (User ohne Kanal).
          const handle = (typed.handle ?? "").trim().toLowerCase();
          if (!HANDLE_PATTERN.test(handle)) {
            throw new APIError("BAD_REQUEST", {
              message:
                "Der Handle braucht 3 bis 30 Zeichen: Kleinbuchstaben, Ziffern, - oder _.",
              code: "HANDLE_INVALID",
            });
          }
          const [userTaken, channelTaken] = await Promise.all([
            prisma.user.findUnique({ where: { handle }, select: { id: true } }),
            prisma.channel.findUnique({ where: { slug: handle }, select: { id: true } }),
          ]);
          const isInitialAdmin =
            Boolean(INITIAL_ADMIN_EMAIL) && typed.email === INITIAL_ADMIN_EMAIL;
          if (
            userTaken ||
            channelTaken ||
            (RESERVED_HANDLES.has(handle) && !isInitialAdmin)
          ) {
            throw new APIError("BAD_REQUEST", {
              message: "Dieser Handle ist schon vergeben.",
              code: "HANDLE_TAKEN",
            });
          }

          // Bootstrapping: Initial-Admin darf sich immer registrieren,
          // unabhängig vom Mode — sonst locked man sich versehentlich aus.
          if (isInitialAdmin) {
            return { data: { ...user, handle } };
          }
          const settings = await prisma.siteSettings
            .findUnique({
              where: { id: "singleton" },
              select: { registrationMode: true },
            })
            .catch(() => null);
          const mode = settings?.registrationMode ?? "OPEN";
          if (mode === "CLOSED") {
            throw new APIError("FORBIDDEN", {
              message: "Registrierung ist aktuell deaktiviert.",
              code: "REGISTRATION_CLOSED",
            });
          }
          if (mode === "INVITE") {
            // v0.3 bringt echte Invite-Tokens. Bis dahin: harte 403 mit Hint,
            // damit der Admin diese Lücke bewusst macht.
            throw new APIError("FORBIDDEN", {
              message: "Registrierung nur mit Invite.",
              code: "INVITE_REQUIRED",
            });
          }
          return { data: { ...user, handle } };
        },
        after: async (user) => {
          const typed = user as unknown as {
            id: string;
            email: string;
            name?: string | null;
            handle?: string;
          };

          if (INITIAL_ADMIN_EMAIL && typed.email === INITIAL_ADMIN_EMAIL) {
            await prisma.user.update({
              where: { id: typed.id },
              data: { role: "ADMIN" },
            });
          }

          if (typed.handle) {
            await prisma.channel.create({
              data: {
                ownerId: typed.id,
                slug: typed.handle,
                displayName: typed.name ?? typed.handle,
              },
            });
          }

          // Fire-and-forget Welcome-Mail — Fehler darf Registrierung nicht
          // blocken, SMTP kann in frischem Setup noch nicht konfiguriert sein.
          if (typed.handle) {
            void sendMail({
              to: typed.email,
              template: "welcome",
              vars: {
                displayName: typed.name ?? typed.handle,
                handle: typed.handle,
              },
            }).catch((err) => {
              console.warn("[auth] Welcome-Mail fehlgeschlagen:", err);
            });
          }
        },
      },
    },
  },
});

export type Auth = typeof auth;
