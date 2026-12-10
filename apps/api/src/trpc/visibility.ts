import { TRPCError } from "@trpc/server";
import { canViewVideo, type Role } from "@play/shared";
import type { Context } from "./context";

// Serverseitige Sichtbarkeitsprüfung für alle Pfade, die eine videoId von
// außen annehmen (Kommentare, Untertitel, Playlists, Verlauf, Später ansehen).
// NOT_FOUND statt FORBIDDEN, damit private IDs nicht bestätigt werden.
export async function assertCanViewVideo(ctx: Context, videoId: string): Promise<void> {
  const video = await ctx.prisma.video.findUnique({
    where: { id: videoId },
    select: { visibility: true, ownerId: true },
  });
  const user = ctx.session?.user as { id: string; role?: string } | undefined;
  const viewer = user ? { id: user.id, role: (user.role ?? "VIEWER") as Role } : null;
  if (!video || !canViewVideo(video, viewer)) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Video nicht gefunden." });
  }
}
