"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  AccountExistsError,
  SignInSchema,
  SignUpSchema,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/lib/firebase/auth";

export type AuthMode = "signin" | "signup";
export type AuthErrors = Partial<Record<"name" | "email" | "password" | "form", string>>;

/** First validation message per field, from zod issues. */
export function fieldErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): AuthErrors {
  const out: AuthErrors = {};
  for (const issue of issues) out[issue.path[0] as keyof AuthErrors] ??= issue.message;
  return out;
}

/** Only same-site paths are allowed as the post-sign-in destination (no open redirects). */
export const safeNext = (next: string | null): string =>
  next?.startsWith("/") && !next.startsWith("//") ? next : "/";

/** State and actions for the sign-in / create-account form. */
export function useAuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [mode, setModeState] = useState<AuthMode>(params.get("mode") === "signup" ? "signup" : "signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<AuthErrors>({});
  const [busy, setBusy] = useState<"email" | "google" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const finish = (): void => router.push(safeNext(params.get("next")));

  const setMode = (m: AuthMode): void => {
    setModeState(m);
    setErrors({});
    setNotice(null);
  };

  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setNotice(null);
    const parsed =
      mode === "signup"
        ? SignUpSchema.safeParse({ name, email, password })
        : SignInSchema.safeParse({ email, password });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    setBusy("email");
    try {
      if (mode === "signup") await signUpWithEmail({ name, email, password });
      else await signInWithEmail({ email, password });
      finish();
    } catch (err) {
      if (err instanceof AccountExistsError) {
        // Same email, wrong or different password: move them to sign-in with the email kept.
        setModeState("signin");
        setPassword("");
        setNotice(err.message);
        return;
      }
      setErrors({ form: (err as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const google = async (): Promise<void> => {
    setErrors({});
    setBusy("google");
    try {
      await signInWithGoogle();
      finish();
    } catch (err) {
      setErrors({ form: (err as Error).message });
    } finally {
      setBusy(null);
    }
  };

  const forgot = async (): Promise<void> => {
    setErrors({});
    try {
      await resetPassword(email);
      setNotice(`We've sent a reset link to ${email.trim()}. Check your inbox.`);
    } catch (err) {
      setErrors({ email: (err as Error).message });
    }
  };

  return {
    mode,
    setMode,
    values: { name, email, password },
    setName,
    setEmail,
    setPassword,
    errors,
    busy,
    notice,
    submit,
    google,
    forgot,
  };
}
