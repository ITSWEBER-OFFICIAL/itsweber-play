"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { trpc } from "@/lib/trpc";
import { Icon } from "@/components/icon";

type Option = {
  key: string;
  href: string;
  kind: "channel" | "video" | "tag";
  label: string;
  hint?: string;
  avatarUrl?: string | null;
};

// Suchfeld mit Knopf rechts und Vorschlags-Dropdown (combobox/listbox).
// Gleiche Optik auf Desktop und Handy. Enter ohne Auswahl sendet das
// umgebende Formular ab (Header navigiert dann zu /search?q=).
export function SearchField({
  inputRef,
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(value.trim()), 200);
    return () => clearTimeout(t);
  }, [value]);

  // Navigation schließt das Dropdown.
  useEffect(() => {
    setOpen(false);
    setActive(-1);
  }, [pathname]);

  // Klick außerhalb schließt.
  useEffect(() => {
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setActive(-1);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, []);

  const enabled = open && debounced.length >= 2;
  const suggest = trpc.search.suggest.useQuery(
    { q: debounced },
    { enabled, staleTime: 30_000, placeholderData: (prev) => prev },
  );

  const options: Option[] = [];
  if (enabled && suggest.data) {
    for (const c of suggest.data.channels) {
      options.push({
        key: `c:${c.id}`,
        href: `/c/${c.slug}`,
        kind: "channel",
        label: c.displayName,
        hint: `@${c.slug}`,
        avatarUrl: c.avatarUrl,
      });
    }
    for (const v of suggest.data.videos) {
      options.push({
        key: `v:${v.id}`,
        href: `/watch/${v.slug}`,
        kind: "video",
        label: v.title,
        hint: v.channelName,
      });
    }
    for (const t of suggest.data.tags) {
      options.push({
        key: `t:${t.tag}`,
        href: `/tag/${encodeURIComponent(t.tag)}`,
        kind: "tag",
        label: `#${t.tag}`,
        hint: `${t.count} ${t.count === 1 ? "Video" : "Videos"}`,
      });
    }
  }
  const showList = enabled && options.length > 0;
  const activeId = showList && active >= 0 ? `${listId}-opt-${active}` : undefined;

  function go(o: Option) {
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur();
    router.push(o.href);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setActive(-1);
      }
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!showList) {
        if (value.trim().length >= 2) setOpen(true);
        return;
      }
      e.preventDefault();
      const n = options.length;
      setActive((a) =>
        e.key === "ArrowDown" ? (a + 1) % n : a <= 0 ? n - 1 : a - 1,
      );
      return;
    }
    if (e.key === "Enter") {
      if (showList && active >= 0 && options[active]) {
        e.preventDefault();
        go(options[active]);
      } else {
        // Normaler Formular-Submit; Dropdown vorher schließen.
        setOpen(false);
      }
    }
  }

  return (
    <div ref={rootRef} className="relative flex min-w-0 flex-1">
      <div className="flex h-10 min-w-0 flex-1 overflow-hidden rounded-full border border-border bg-surface transition focus-within:border-brand focus-within:[box-shadow:0_0_0_3px_color-mix(in_srgb,var(--color-brand)_18%,transparent)]">
        <input
          ref={inputRef}
          name="q"
          type="search"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => {
            if (value.trim().length >= 2) setOpen(true);
          }}
          onKeyDown={onKeyDown}
          placeholder="Suchen"
          aria-label="Videos, Kanäle und Tags durchsuchen"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          autoComplete="off"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent pl-5 pr-3 text-[15px] text-foreground outline-none placeholder:text-dim"
        />
        <button
          type="submit"
          onClick={() => setOpen(false)}
          aria-label="Suchen"
          className="grid w-14 shrink-0 place-items-center border-l border-border bg-surface-raised text-muted transition hover:text-foreground"
        >
          <Icon name="search" size={18} />
        </button>
      </div>

      <ul
        id={listId}
        role="listbox"
        aria-label="Suchvorschläge"
        hidden={!showList}
        className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-border bg-surface py-1.5 shadow-xl"
      >
        {options.map((o, i) => (
          <li
            key={o.key}
            id={`${listId}-opt-${i}`}
            role="option"
            aria-selected={i === active}
            // mousedown nicht verlieren lassen, sonst schließt der Blur zuerst.
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => go(o)}
            onMouseEnter={() => setActive(i)}
            className={
              "flex cursor-pointer items-center gap-3 px-3 py-2 " +
              (i === active ? "bg-surface-raised" : "")
            }
          >
            {o.kind === "channel" ? (
              o.avatarUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={o.avatarUrl}
                  alt=""
                  className="h-8 w-8 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-teal-700 text-sm font-bold text-neutral-900"
                >
                  {o.label[0]?.toUpperCase() ?? "?"}
                </span>
              )
            ) : (
              <span
                aria-hidden
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-raised text-muted"
              >
                <Icon name={o.kind === "video" ? "play" : "tag"} size={16} />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-foreground">
                {o.label}
              </span>
              {o.hint && (
                <span className="mono block truncate text-[10px] text-dim">
                  {o.kind === "channel" ? "Kanal · " : ""}
                  {o.hint}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
