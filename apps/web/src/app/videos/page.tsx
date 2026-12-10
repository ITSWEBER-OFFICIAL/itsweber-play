import type { Metadata } from "next";
import { VideosClient } from "./videos-client";

export const metadata: Metadata = {
  title: "Alle Videos — ITSWEBER Play",
};

export default async function VideosPage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string }>;
}) {
  const { sort } = await searchParams;
  return <VideosClient sort={sort === "popular" ? "popular" : "latest"} />;
}
