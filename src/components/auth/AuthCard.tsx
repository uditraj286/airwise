"use client";

import { ArrowRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId } from "react";
import { errorProps, Field, inputClass, PasswordInput } from "@/components/auth/fields";
import { GoogleMark } from "@/components/auth/GoogleMark";
import { useAuthForm, type AuthMode } from "@/components/auth/useAuthForm";
import { Segmented } from "@/components/ui/Segmented";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { useCloudStatus } from "@/lib/firebase/sync";
import { SAMPLE_PROFILE, useProfile } from "@/lib/profile/store";

const COPY: Record<AuthMode, { title: string; lead: string; submit: string }> = {
  signin: {
    title: "Welcome back",
    lead: "Sign in to see your family's plan on any device.",
    submit: "Sign in",
  },
  signup: {
    title: "Create your account",
    lead: "Save your household and progress, and pick up on any device.",
    submit: "Create account",
  },
};

/** Sign in / create account form with Google, inline validation and guest access. */
export function AuthCard() {
  const cloud = useCloudStatus();
  const form = useAuthForm();
  const { mode, values, errors, busy, notice } = form;
  const ids = { name: useId(), email: useId(), password: useId() };

  if (cloud.state === "ready" && !cloud.isAnonymous) return <SignedIn who={cloud.email ?? cloud.name} />;

  const forgotLink = (
    <button
      type="button"
      onClick={() => void form.forgot()}
      className="text-caption text-muted underline-offset-2 hover:text-ink hover:underline"
    >
      Forgot password?
    </button>
  );

  return (
    <div className="animate-in w-full max-w-sm">
      <h1 className="text-[28px] font-medium tracking-tight">{COPY[mode].title}</h1>
      <p className="mt-1.5 text-muted">{COPY[mode].lead}</p>

      {!isFirebaseConfigured() && (
        <p
          role="status"
          className="mt-4 rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-caption text-muted"
        >
          Accounts are switched off on this deployment, so sign-in won&apos;t work here yet. You can still use
          everything as a guest; your household stays on this device.
        </p>
      )}

      <div className="mt-6">
        <Segmented<AuthMode>
          label="Account"
          value={mode}
          onChange={form.setMode}
          options={[
            { value: "signin", label: "Sign in" },
            { value: "signup", label: "Create account" },
          ]}
        />
      </div>

      <button
        type="button"
        onClick={() => void form.google()}
        disabled={busy !== null}
        className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 text-[15px] font-medium transition-colors duration-200 hover:bg-subtle disabled:opacity-60"
      >
        {busy === "google" ? (
          <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
        ) : (
          <GoogleMark />
        )}
        Continue with Google
      </button>

      <div className="my-5 flex items-center gap-3 text-caption text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={(e) => void form.submit(e)} noValidate className="space-y-4">
        {mode === "signup" && (
          <Field label="Your name" id={ids.name} error={errors.name}>
            <input
              id={ids.name}
              className={inputClass}
              value={values.name}
              onChange={(e) => form.setName(e.target.value)}
              autoComplete="given-name"
              placeholder="Priya"
              {...errorProps(ids.name, errors.name)}
            />
          </Field>
        )}
        <Field label="Email" id={ids.email} error={errors.email}>
          <input
            id={ids.email}
            type="email"
            className={inputClass}
            value={values.email}
            onChange={(e) => form.setEmail(e.target.value)}
            autoComplete="email"
            inputMode="email"
            placeholder="you@example.com"
            {...errorProps(ids.email, errors.email)}
          />
        </Field>
        <Field
          label="Password"
          id={ids.password}
          error={errors.password}
          hint={
            mode === "signin" ? forgotLink : <span className="text-caption text-muted">8+ characters</span>
          }
        >
          <PasswordInput
            id={ids.password}
            value={values.password}
            onChange={(e) => form.setPassword(e.target.value)}
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            {...errorProps(ids.password, errors.password)}
          />
        </Field>

        {errors.form && (
          <div role="alert" className="rounded-xl bg-bad/10 px-3 py-2.5 text-label text-bad">
            <p>{errors.form}</p>
            {mode === "signin" && values.email && (
              <button
                type="button"
                onClick={() => void form.forgot()}
                className="mt-1.5 font-medium underline underline-offset-2"
              >
                Email me a reset link
              </button>
            )}
          </div>
        )}
        {notice && (
          <p role="status" className="rounded-xl bg-brand/10 px-3 py-2.5 text-label text-ink">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={busy !== null}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-brand px-4 py-3 text-[15px] font-medium text-onbrand transition-colors duration-200 hover:bg-brand-strong disabled:opacity-60"
        >
          {busy === "email" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {COPY[mode].submit}
        </button>
      </form>

      <GuestOptions />
    </div>
  );
}

function SignedIn({ who }: { who: string | null | undefined }) {
  return (
    <div className="animate-in w-full max-w-sm text-center">
      <h1 className="text-2xl font-medium tracking-tight">You&apos;re signed in</h1>
      <p className="mt-2 text-muted">{who}</p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-label font-medium text-onbrand"
      >
        Go to your dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

/** Use AirWise without an account: as a new guest household, or with a sample family to look around. */
function GuestOptions() {
  const router = useRouter();
  const { save } = useProfile();
  return (
    <>
      <div className="mt-6 flex flex-col items-center gap-2 text-label text-muted">
        <p>
          Just looking?{" "}
          <button
            type="button"
            onClick={() => router.push("/setup?new=1")}
            className="font-medium text-ink underline-offset-2 hover:underline"
          >
            Continue as a guest
          </button>
        </p>
        <button
          type="button"
          onClick={() => {
            save(SAMPLE_PROFILE);
            router.push("/");
          }}
          className="text-caption underline-offset-2 hover:text-ink hover:underline"
        >
          Or try AirWise with a sample family
        </button>
      </div>
      <p className="mt-3 text-center text-caption text-muted">
        Your household details stay private to your account.
      </p>
    </>
  );
}
