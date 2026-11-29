"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SAMPLE_PROFILE, useProfile } from "@/lib/profile/store";

/** Shown on /login when the visitor already has an account session. */
export function SignedIn({ who }: { who: string | null | undefined }) {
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
export function GuestOptions() {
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
