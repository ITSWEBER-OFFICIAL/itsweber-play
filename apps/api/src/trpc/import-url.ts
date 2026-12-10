import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { TRPCError } from "@trpc/server";

// Schutz vor SSRF beim URL-Import: yt-dlp läuft im selben Container wie
// Postgres, MinIO und Redis und sieht das LAN. Nur öffentliche http(s)-Ziele
// zulassen. Weiterleitungen prüft das nicht, es schließt aber die direkten
// Wege auf 127.0.0.1, private Netze und Link-Local-Adressen.

function isPrivateV4(ip: string): boolean {
  const [a = 0, b = 0] = ip.split(".").map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

function isPrivateV6(ip: string): boolean {
  const v = ip.toLowerCase();
  if (v === "::" || v === "::1") return true;
  if (v.startsWith("::ffff:")) return isPrivateV4(v.slice(7));
  return /^(fc|fd|fe8|fe9|fea|feb|ff)/.test(v);
}

function isPrivateAddress(ip: string): boolean {
  return isIP(ip) === 4 ? isPrivateV4(ip) : isPrivateV6(ip);
}

export async function assertPublicImportUrl(raw: string): Promise<void> {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Die Adresse ist ungültig." });
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Nur http- und https-Adressen sind erlaubt." });
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  let addresses: string[];
  try {
    addresses = isIP(host)
      ? [host]
      : (await lookup(host, { all: true })).map((r) => r.address);
  } catch {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Der Server dieser Adresse ist nicht erreichbar." });
  }
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Interne oder lokale Adressen können nicht importiert werden." });
  }
}
