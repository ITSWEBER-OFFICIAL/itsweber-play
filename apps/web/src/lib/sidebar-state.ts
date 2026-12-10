"use client";

import { useSyncExternalStore } from "react";

// Zustand der linken Seitenleiste (Desktop): schmale Icon-Leiste oder breit
// mit Beschriftung. Header (Menü-Knopf) und Seitenleiste teilen ihn, die Wahl
// bleibt im localStorage erhalten.

const KEY = "play.sidebar-expanded";
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setSidebarExpanded(value: boolean) {
  try {
    window.localStorage.setItem(KEY, value ? "1" : "0");
  } catch {
    // Privatmodus: Zustand gilt dann nur bis zum Neuladen.
  }
  listeners.forEach((l) => l());
}

export function toggleSidebar() {
  setSidebarExpanded(!read());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSidebarExpanded(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}
