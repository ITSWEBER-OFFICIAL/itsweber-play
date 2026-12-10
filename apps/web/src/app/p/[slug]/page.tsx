import { notFound } from "next/navigation";
import { StaticPageView } from "@/components/static-page-view";
import { fetchStaticPage } from "@/lib/static-page-ssr";

export const revalidate = 3600;

export default async function CustomStaticPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await fetchStaticPage(slug);
  if (!page) notFound();
  return <StaticPageView page={page} />;
}
