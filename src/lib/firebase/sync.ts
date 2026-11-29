"use client";

import {
  GoogleAuthProvider,
  linkWithPopup,
  onAuthStateChanged,
  signInAnonymously,
  signInWithCredential,
  signOut,
  type User,
} from "firebase/auth";
import { getFirebase } from "@/lib/firebase/client";
import { buildDayRecord } from "@/lib/firebase/dayRecord";
import { deleteUserData, loadProfile, saveDay, saveProfile } from "@/lib/firebase/repo";
import { ProfileSchema } from "@/lib/profile/schema";
import { doneStore, planStore, profileStore, todayKey } from "@/lib/profile/store";
import { friendlyCloudError } from "@/lib/firebase/errors";
import { markSynced, refreshCloudUser, setStatus } from "@/lib/firebase/status";
import { errorMessage, logWarn } from "@/lib/log";
import { runInBackground } from "@/lib/async";

export { useCloudStatus, refreshCloudUser, type CloudState } from "@/lib/firebase/status";
export { friendlyCloudError } from "@/lib/firebase/errors";

let started = false;
let applyingRemote = false;
let revision = 0;

function localProfileKey(uid: string): string {
  return `airwise.account-profile.${uid}`;
}

function preserveProfile(uid: string): void {
  try {
    const profile = profileStore.read();
    if (profile) localStorage.setItem(localProfileKey(uid), JSON.stringify(profile));
    else localStorage.removeItem(localProfileKey(uid));
  } catch {
    // Cloud storage remains available when browser storage is disabled.
  }
}

function switchProfile(uid: string): void {
  clearTimeout(profileTimer);
  try {
    const previous = localStorage.getItem("airwise.active-profile");
    localStorage.setItem("airwise.active-profile", uid);
    if (!previous || previous === uid) return;
    applyingRemote = true;
    const saved = localStorage.getItem(localProfileKey(uid));
    const parsed = ProfileSchema.safeParse(saved ? JSON.parse(saved) : null);
    profileStore.write(parsed.success ? parsed.data : null);
    doneStore.write(null);
    planStore.write(null);
    localStorage.removeItem("airwise.chat.v1");
  } catch {
    // Restore from the cloud if the local copy is unavailable.
  } finally {
    applyingRemote = false;
  }
}
let currentUid: string | null = null;
let profileTimer: ReturnType<typeof setTimeout> | undefined;

function fail(err: unknown): void {
  logWarn("sync", `Cloud sync error: ${errorMessage(err)}`);
}

/** Push the saved (non-demo) profile, debounced so form edits don't spam writes. */
function queueProfilePush(): void {
  const fb = getFirebase();
  const profile = profileStore.read();
  if (!fb || !currentUid || applyingRemote) return;
  preserveProfile(currentUid);
  clearTimeout(profileTimer);
  if (!profile) return;
  const uid = currentUid;
  profileTimer = setTimeout(() => {
    saveProfile(fb.db, uid, profile).then(markSynced, fail);
  }, 600);
}

/** Log today's plan and progress to airwise_users/{uid}/days/{date}. */
function pushDay(): void {
  const fb = getFirebase();
  const cached = planStore.read();
  if (!fb || !currentUid || applyingRemote || !cached || cached.date !== todayKey()) return;
  const done = doneStore.read();
  const doneIds = done && done.date === todayKey() ? done.ids : [];
  saveDay(fb.db, currentUid, buildDayRecord(cached.date, cached.plan, doneIds)).then(markSynced, fail);
}

/** Restore the account profile locally, using Firestore on a device without a saved copy. */
async function reconcile(user: User): Promise<void> {
  const fb = getFirebase();
  if (!fb) return;
  const run = ++revision;
  switchProfile(user.uid);
  currentUid = user.uid;
  const local = profileStore.read();
  setStatus({ state: "connecting" });
  try {
    const remote = await loadProfile(fb.db, user.uid);
    if (run !== revision) return;
    if (remote && !local && !profileStore.read()) {
      applyingRemote = true;
      profileStore.write(remote);
      applyingRemote = false;
    } else if (profileStore.read()) {
      saveProfile(fb.db, user.uid, profileStore.read()!).catch(fail);
    }
    preserveProfile(user.uid);
    refreshCloudUser(user);
    pushDay();
    markSynced();
  } catch (err) {
    if (run !== revision) return;
    applyingRemote = false;
    refreshCloudUser(user);
    fail(err);
  }
}

/** Start syncing once per page load. Signs in anonymously so no personal account is required. */
export function startCloudSync(): void {
  if (started) return;
  started = true;
  const fb = getFirebase();
  if (!fb) return;
  setStatus({ state: "connecting" });
  onAuthStateChanged(fb.auth, (user) => {
    if (!user) {
      revision += 1;
      clearTimeout(profileTimer);
      currentUid = null;
      setStatus({ state: "connecting" });
      signInAnonymously(fb.auth).catch((err: { code?: string; message?: string }) =>
        setStatus({ state: "error", message: friendlyCloudError(err) }),
      );
      return;
    }
    runInBackground(reconcile(user));
  });
  profileStore.subscribe(queueProfilePush);
  doneStore.subscribe(pushDay);
  planStore.subscribe(pushDay);
}

/**
 * Upgrade the anonymous account to Google so the same data follows the family to other devices.
 * If that Google account already has AirWise data, switch to it (its cloud copy is restored).
 */
export async function linkGoogleAccount(): Promise<void> {
  const fb = getFirebase();
  if (!fb?.auth.currentUser) throw new Error("Cloud sync is not available.");
  const provider = new GoogleAuthProvider();
  try {
    const { user } = await linkWithPopup(fb.auth.currentUser, provider);
    await reconcile(user);
  } catch (err) {
    const credential = GoogleAuthProvider.credentialFromError(err as never);
    if ((err as { code?: string }).code === "auth/credential-already-in-use" && credential) {
      await signInWithCredential(fb.auth, credential); // onAuthStateChanged reconciles
      return;
    }
    throw new Error(friendlyCloudError(err as { code?: string; message?: string }));
  }
}

/** Sign out of Google; a fresh anonymous session starts automatically. */
export async function signOutCloud(): Promise<void> {
  const fb = getFirebase();
  if (fb) await signOut(fb.auth);
}

/** Remove this user's cloud data (profile, day log, pledge). */
export async function deleteCloudData(): Promise<void> {
  clearTimeout(profileTimer);
  const fb = getFirebase();
  if (fb && currentUid) await deleteUserData(fb.db, currentUid);
}
