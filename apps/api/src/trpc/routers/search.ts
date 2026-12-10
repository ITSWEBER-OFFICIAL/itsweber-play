// Cross-entity search. Für v0.1 bleiben wir bei ILIKE (Postgres-FTS kommt
// später, wenn die Content-Menge steigt). Der Suchstring wird in Wörter
// zerlegt: jedes Wort muss in irgendeinem Feld vorkommen, zusätzlich zählt die
// Variante ohne Leerzeichen („roter kaul“ findet „Roterkaul“). Die Relevanz
// wird in JS über eine größere Kandidatenmenge berechnet.

import { z } from "zod";
import { Prisma } from "@play/db";
import { router, publicProcedure } from "../init";

const MAX_TOKENS = 6;

function tokenize(q: string): string[] {
  const seen = new Set<string>();
  for (const raw of q.toLowerCase().split(/\s+/)) {
    if (raw) seen.add(raw);
    if (seen.size >= MAX_TOKENS) break;
  }
  return [...seen];
}

// Variante ohne Leerzeichen, nur bei mehreren Wörtern sinnvoll.
function joinedVariant(tokens: string[]): string | null {
  return tokens.length > 1 ? tokens.join("") : null;
}

// Escaping für den rohen LIKE (Tags). Prisma-`contains` escaped selbst.
function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

// AND über Tokens, OR über Felder; zusätzlich Treffer der zusammengezogenen Variante.
function textWhere<T>(
  tokens: string[],
  fieldMatch: (term: string) => T[],
  extraPerToken?: (term: string) => T[],
): { OR: ({ AND: { OR: T[] }[] } | { OR: T[] })[] } {
  const perToken = (t: string) => ({
    OR: [...fieldMatch(t), ...(extraPerToken ? extraPerToken(t) : [])],
  });
  const joined = joinedVariant(tokens);
  return {
    OR: [
      { AND: tokens.map(perToken) },
      ...(joined ? [{ OR: fieldMatch(joined) }] : []),
    ],
  };
}

function has(text: string | null | undefined, term: string): boolean {
  return !!text && text.toLowerCase().includes(term);
}

// Einfaches Scoring: Titel/Name vor Slug vor Beschreibung.
function score(
  tokens: string[],
  phrase: string,
  fields: {
    primary: string;
    slug: string;
    description?: string | null;
    tags?: string[];
  },
): number {
  const joined = joinedVariant(tokens);
  const primary = fields.primary.toLowerCase();
  let s = 0;
  if (primary === phrase) s += 40;
  if (primary.includes(phrase)) s += 20;
  if (joined && primary.replace(/\s+/g, "").includes(joined)) s += 15;
  for (const t of tokens) {
    if (has(fields.primary, t)) s += 10;
    if (has(fields.slug, t)) s += 4;
    if (fields.tags?.includes(t)) s += 6;
    if (has(fields.description, t)) s += 2;
  }
  return s;
}

function sortByScore<T>(
  items: T[],
  scoreOf: (i: T) => number,
  tieOf?: (i: T) => number,
): T[] {
  return items
    .map((i) => ({ i, s: scoreOf(i), t: tieOf ? tieOf(i) : 0 }))
    .sort((a, b) => b.s - a.s || b.t - a.t)
    .map((x) => x.i);
}

async function findTags(
  prisma: { $queryRaw: <T>(q: Prisma.Sql) => Prisma.PrismaPromise<T> },
  tokens: string[],
  limit: number,
): Promise<{ tag: string; count: number }[]> {
  const conds = tokens.map(
    (t) => Prisma.sql`LOWER(tag) LIKE ${"%" + escapeLike(t) + "%"}`,
  );
  const rows = await prisma
    .$queryRaw<{ tag: string; count: bigint }[]>(
      Prisma.sql`
        SELECT LOWER(tag) AS tag, COUNT(*)::bigint AS count
        FROM "Video", unnest(tags) AS tag
        WHERE (${Prisma.join(conds, " OR ")})
          AND visibility = 'PUBLIC' AND status = 'LIVE'
        GROUP BY LOWER(tag)
        ORDER BY count DESC
        LIMIT ${limit}
      `,
    )
    .catch(() => [] as { tag: string; count: bigint }[]);
  return rows.map((r) => ({ tag: r.tag, count: Number(r.count) }));
}

const videoSelect = {
  id: true,
  slug: true,
  title: true,
  description: true,
  tags: true,
  thumbnailKey: true,
  durationSec: true,
  viewCount: true,
  publishedAt: true,
  format: true,
  channel: { select: { slug: true, displayName: true, avatarUrl: true } },
} satisfies Prisma.VideoSelect;

function videoWhereFor(tokens: string[]): Prisma.VideoWhereInput {
  return {
    visibility: "PUBLIC",
    status: "LIVE",
    ...textWhere<Prisma.VideoWhereInput>(
      tokens,
      (term) => [
        { title: { contains: term, mode: "insensitive" } },
        { description: { contains: term, mode: "insensitive" } },
        { slug: { contains: term, mode: "insensitive" } },
      ],
      (term) => [{ tags: { has: term } }],
    ),
  };
}

function channelWhereFor(tokens: string[]): Prisma.ChannelWhereInput {
  return textWhere<Prisma.ChannelWhereInput>(tokens, (term) => [
    { displayName: { contains: term, mode: "insensitive" } },
    { slug: { contains: term, mode: "insensitive" } },
    { description: { contains: term, mode: "insensitive" } },
  ]);
}

export const searchRouter = router({
  all: publicProcedure
    .input(
      z.object({
        q: z.string().trim().min(1).max(200),
        categorySlug: z.string().optional(),
        limit: z.number().int().min(1).max(48).default(24),
      }),
    )
    .query(async ({ ctx, input }) => {
      const q = input.q;
      const limit = input.limit;
      const tokens = tokenize(q);
      const phrase = tokens.join(" ");

      // `where` baut auf OR auf, die Kategorie wird per AND ergänzt.
      const videoWhere = videoWhereFor(tokens);
      if (input.categorySlug) {
        videoWhere.category = { slug: input.categorySlug };
      }

      const [videoRows, channelRows, playlistRows, tags] = await Promise.all([
        ctx.prisma.video.findMany({
          where: videoWhere,
          orderBy: { publishedAt: "desc" },
          take: Math.max(limit * 4, 100),
          select: videoSelect,
        }),
        ctx.prisma.channel.findMany({
          where: channelWhereFor(tokens),
          take: 40,
          select: {
            id: true,
            slug: true,
            displayName: true,
            description: true,
            avatarUrl: true,
            _count: {
              select: {
                videos: { where: { visibility: "PUBLIC", status: "LIVE" } },
                subscriptions: true,
              },
            },
          },
        }),
        ctx.prisma.playlist.findMany({
          where: {
            visibility: "PUBLIC",
            ...textWhere<Prisma.PlaylistWhereInput>(tokens, (term) => [
              { title: { contains: term, mode: "insensitive" } },
              { description: { contains: term, mode: "insensitive" } },
              { slug: { contains: term, mode: "insensitive" } },
            ]),
          },
          orderBy: { updatedAt: "desc" },
          take: 40,
          select: {
            id: true,
            slug: true,
            title: true,
            description: true,
            channel: { select: { slug: true, displayName: true } },
            _count: { select: { items: true } },
          },
        }),
        findTags(ctx.prisma, tokens, 8),
      ]);

      const videos = sortByScore(
        videoRows,
        (v) =>
          score(tokens, phrase, {
            primary: v.title,
            slug: v.slug,
            description: v.description,
            tags: v.tags,
          }),
        (v) => v.publishedAt?.getTime() ?? 0,
      )
        .slice(0, limit)
        .map(({ description: _d, tags: _t, ...rest }) => rest);

      const channels = sortByScore(channelRows, (c) =>
        score(tokens, phrase, {
          primary: c.displayName,
          slug: c.slug,
          description: c.description,
        }),
      )
        .slice(0, 8)
        .map(({ description: _d, ...rest }) => rest);

      const playlists = sortByScore(playlistRows, (p) =>
        score(tokens, phrase, {
          primary: p.title,
          slug: p.slug,
          description: p.description,
        }),
      )
        .slice(0, 8)
        .map(({ description: _d, ...rest }) => rest);

      return { query: q, videos, channels, playlists, tags };
    }),

  // Schnelle Vorschläge fürs Header-Dropdown (4 Kanäle, 5 Videos, 3 Tags).
  suggest: publicProcedure
    .input(z.object({ q: z.string().trim().min(1).max(100) }))
    .query(async ({ ctx, input }) => {
      const tokens = tokenize(input.q);
      const phrase = tokens.join(" ");

      const [videoRows, channelRows, tags] = await Promise.all([
        ctx.prisma.video.findMany({
          where: videoWhereFor(tokens),
          orderBy: { publishedAt: "desc" },
          take: 30,
          select: videoSelect,
        }),
        ctx.prisma.channel.findMany({
          where: channelWhereFor(tokens),
          take: 20,
          select: {
            id: true,
            slug: true,
            displayName: true,
            description: true,
            avatarUrl: true,
          },
        }),
        findTags(ctx.prisma, tokens, 3),
      ]);

      const videos = sortByScore(
        videoRows,
        (v) =>
          score(tokens, phrase, {
            primary: v.title,
            slug: v.slug,
            description: v.description,
            tags: v.tags,
          }),
        (v) => v.publishedAt?.getTime() ?? 0,
      )
        .slice(0, 5)
        .map((v) => ({
          id: v.id,
          slug: v.slug,
          title: v.title,
          channelName: v.channel.displayName,
        }));

      const channels = sortByScore(channelRows, (c) =>
        score(tokens, phrase, {
          primary: c.displayName,
          slug: c.slug,
          description: c.description,
        }),
      )
        .slice(0, 4)
        .map((c) => ({
          id: c.id,
          slug: c.slug,
          displayName: c.displayName,
          avatarUrl: c.avatarUrl,
        }));

      return { channels, videos, tags };
    }),

  // Listet alle Public-LIVE-Videos mit einem bestimmten Tag (lowercase).
  // Frontend: /tag/[tag]
  byTag: publicProcedure
    .input(
      z.object({
        tag: z.string().trim().toLowerCase().min(1).max(60),
        limit: z.number().int().min(1).max(48).default(24),
      }),
    )
    .query(async ({ ctx, input }) => {
      const videos = await ctx.prisma.video.findMany({
        where: {
          visibility: "PUBLIC",
          status: "LIVE",
          tags: { has: input.tag },
        },
        orderBy: { publishedAt: "desc" },
        take: input.limit,
        select: {
          id: true,
          slug: true,
          title: true,
          thumbnailKey: true,
          durationSec: true,
          viewCount: true,
          publishedAt: true,
          format: true,
          channel: { select: { slug: true, displayName: true, avatarUrl: true } },
        },
      });
      return { tag: input.tag, videos };
    }),
});
