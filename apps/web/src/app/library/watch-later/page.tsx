"use client";

import { trpc } from "@/lib/trpc";
import { toast } from "@/lib/toast";
import {
  LibraryGate,
  LibraryListView,
} from "@/components/library-list";
import type { VideoCardData } from "@/components/video-card";

export default function WatchLaterPage() {
  return (
    <LibraryGate
      title="Später ansehen"
      hint="Melde dich an, um deine gemerkten Videos zu sehen."
    >
      <WatchLater />
    </LibraryGate>
  );
}

function WatchLater() {
  const utils = trpc.useUtils();
  const query = trpc.watchLater.list.useInfiniteQuery(
    { limit: 24 },
    { getNextPageParam: (last) => last.nextCursor },
  );
  const remove = trpc.watchLater.toggle.useMutation({
    onSuccess: (_res, vars) => {
      toast.success("Aus „Später ansehen“ entfernt");
      utils.watchLater.list.invalidate();
      utils.watchLater.isSaved.invalidate({ videoId: vars.videoId });
    },
    onError: (err) => toast.error(err.message),
  });

  const items = (query.data?.pages ?? []).flatMap((p) =>
    p.items.map((r) => r.video as VideoCardData),
  );

  return (
    <LibraryListView
      title="Später ansehen"
      subtitle="Videos, die du dir gemerkt hast."
      items={items}
      loading={query.isPending}
      errorMessage={query.error?.message}
      empty="Keine gespeicherten Videos. Nutze das Merken-Symbol auf einer Video-Seite."
      hasMore={!!query.hasNextPage}
      loadingMore={query.isFetchingNextPage}
      onLoadMore={() => query.fetchNextPage()}
      onRemove={(videoId) => remove.mutate({ videoId })}
      removeLabel="Aus der Liste entfernen"
      removing={remove.isPending}
    />
  );
}
