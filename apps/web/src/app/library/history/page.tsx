"use client";

import { trpc } from "@/lib/trpc";
import { toast } from "@/lib/toast";
import { Icon } from "@/components/icon";
import {
  LibraryGate,
  LibraryListView,
} from "@/components/library-list";
import type { VideoCardData } from "@/components/video-card";

export default function HistoryPage() {
  return (
    <LibraryGate
      title="Verlauf"
      hint="Melde dich an, um deinen Verlauf zu sehen."
    >
      <History />
    </LibraryGate>
  );
}

function History() {
  const utils = trpc.useUtils();
  const query = trpc.history.list.useInfiniteQuery(
    { limit: 24 },
    { getNextPageParam: (last) => last.nextCursor },
  );
  const clear = trpc.history.clear.useMutation({
    onSuccess: () => {
      toast.success("Verlauf gelöscht");
      utils.history.list.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const items = (query.data?.pages ?? []).flatMap((p) =>
    p.items.map((r) => r.video as VideoCardData),
  );

  return (
    <LibraryListView
      title="Verlauf"
      subtitle="Alle Videos, die du zuletzt angesehen hast."
      items={items}
      loading={query.isPending}
      errorMessage={query.error?.message}
      empty="Noch kein Verlauf. Sieh dir ein Video an und es erscheint hier."
      hasMore={!!query.hasNextPage}
      loadingMore={query.isFetchingNextPage}
      onLoadMore={() => query.fetchNextPage()}
      headerAction={
        items.length > 0 ? (
          <button
            type="button"
            onClick={() => clear.mutate()}
            disabled={clear.isPending}
            className="flex items-center gap-1.5 text-sm text-muted transition hover:text-danger disabled:opacity-50"
          >
            <Icon name="trash" size={14} />
            Verlauf löschen
          </button>
        ) : null
      }
    />
  );
}
