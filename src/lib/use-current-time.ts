"use client";

import { useSyncExternalStore } from "react";

let cachedTimestamp: number | null = null;

function subscribeCurrentTime(onStoreChange: () => void) {
  const intervalId = window.setInterval(() => {
    cachedTimestamp = Date.now();
    onStoreChange();
  }, 60_000);

  return () => {
    window.clearInterval(intervalId);
  };
}

function getClientTimeSnapshot(): number {
  if (cachedTimestamp === null) {
    cachedTimestamp = Date.now();
  }
  return cachedTimestamp;
}

function getServerTimeSnapshot(): null {
  return null;
}

/**
 * Returns a hydration-safe, referentially stable client timestamp that updates
 * once per minute. Prevents React error #185 from calling Date.now() directly
 * inside useSyncExternalStore's getSnapshot.
 */
export function useCurrentTime(): number | null {
  return useSyncExternalStore(
    subscribeCurrentTime,
    getClientTimeSnapshot,
    getServerTimeSnapshot
  );
}
