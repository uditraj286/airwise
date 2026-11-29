"use client";

import type { User } from "firebase/auth";
import { useSyncExternalStore } from "react";
import { setAccountOwner } from "@/lib/profile/store";

/** Cloud sync status, shared by the sync engine and the UI. */
export type CloudState =
  | { state: "off" }
  | { state: "connecting" }
  | {
      state: "ready";
      uid: string;
      isAnonymous: boolean;
      email: string | null;
      name: string | null;
      lastSyncedAt: number | null;
    }
  | { state: "error"; message: string };

const OFF: CloudState = { state: "off" };
let status: CloudState = OFF;
const listeners = new Set<() => void>();
export const setStatus = (next: CloudState): void => {
  setAccountOwner(
    next.state === "ready" && !next.isAnonymous ? (next.name ?? next.email?.split("@")[0] ?? null) : null,
  );
  status = next;
  listeners.forEach((l) => l());
};

/** Reactive cloud status for the UI (Settings badge, community card, weekly history). */
export function useCloudStatus(): CloudState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => status,
    () => OFF, // stable reference: a new object per call makes React re-render in a loop
  );
}

/** Publish the signed-in user's identity to the UI (also used after linking, which doesn't fire an auth event). */
export function refreshCloudUser(user: User): void {
  setStatus({
    state: "ready",
    uid: user.uid,
    isAnonymous: user.isAnonymous,
    email: user.email,
    name:
      user.displayName ||
      user.providerData?.find((provider) => provider.providerId === "google.com")?.displayName ||
      null,
    lastSyncedAt: status.state === "ready" ? status.lastSyncedAt : null,
  });
}

/** Stamp the last successful cloud write. */
export function markSynced(): void {
  if (status.state === "ready") setStatus({ ...status, lastSyncedAt: Date.now() });
}
