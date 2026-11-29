"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ComponentType, ReactNode } from "react";
import { Logo } from "@/components/layout/Logo";
import { Stepper } from "@/components/onboarding/Stepper";
import { HomeStep, TravelStep, WhereStep, WhoStep, type StepProps } from "@/components/onboarding/steps";
import { useWizard } from "@/components/onboarding/useWizard";
import { PageHeader, pillPrimary, pillSecondary } from "@/components/ui/PageHeader";
import { DEMO_PROFILE, type Profile } from "@/lib/profile/schema";
import { SAMPLE_PROFILE, useProfile } from "@/lib/profile/store";
import { freshDraft, STEP_IDS, type StepId } from "@/lib/profile/wizard";

const STEP_VIEW: Record<StepId, ComponentType<StepProps>> = {
  where: WhereStep,
  who: WhoStep,
  home: HomeStep,
  travel: TravelStep,
};

type Mode = "setup" | "edit";

function submitLabel(last: boolean, mode: Mode): string {
  if (!last) return "Continue";
  return mode === "setup" ? "Go to my dashboard" : "Save household";
}

/**
 * Household setup as a 4-step wizard. `setup` is the full-screen first-run flow after sign-up or "Continue as guest";
 * `edit` is the Household page, where every step can be opened directly. `fresh` ignores any household already
 * on this device, so a guest is always asked for their own details.
 */
export function OnboardingForm({ mode = "edit", fresh = false }: { mode?: Mode; fresh?: boolean }) {
  const { profile, save, isDemo } = useProfile();
  const initial = fresh
    ? freshDraft({ ...DEMO_PROFILE, language: profile.language }, true)
    : freshDraft(profile, isDemo || profile.sample === true);
  return <Wizard key={fresh ? "fresh" : JSON.stringify(profile)} initial={initial} save={save} mode={mode} />;
}

function Wizard({ initial, save, mode }: { initial: Profile; save: (p: Profile) => void; mode: Mode }) {
  const wizard = useWizard(initial, save);
  const { draft, setDraft, index, step, last, error, stepRef, go, finish, onSubmit } = wizard;
  const StepView = STEP_VIEW[step];

  const stepper = <Stepper steps={STEP_IDS} index={index} allClickable={mode === "edit"} onGo={go} />;
  const form = (
    <form onSubmit={onSubmit} noValidate className="flex min-h-full flex-col">
      <Progress index={index} total={STEP_IDS.length} />
      <div ref={stepRef} key={step} tabIndex={-1} className="animate-in flex-1 focus:outline-none">
        <StepView draft={draft} onChange={setDraft} />
      </div>
      {error && (
        <p role="alert" className="mt-6 rounded-xl bg-bad/10 px-3 py-2.5 text-label text-bad">
          {error}
        </p>
      )}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        {index > 0 ? (
          <button type="button" onClick={() => go(index - 1)} className={pillSecondary}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
          </button>
        ) : (
          <span />
        )}
        <div className="flex gap-3">
          {mode === "edit" && !last && (
            <button type="button" onClick={finish} className={pillSecondary}>
              Save changes
            </button>
          )}
          <button type="submit" className={pillPrimary}>
            {submitLabel(last, mode)}
            {!last && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </div>
      </div>
    </form>
  );

  return mode === "setup" ? (
    <SetupLayout stepper={stepper} form={form} onSample={() => save(SAMPLE_PROFILE)} />
  ) : (
    <div className="space-y-6">
      <PageHeader
        title="Your household"
        subtitle="Who you are and how you live shapes every number in your plan. Everything stays private to you."
      />
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div className="card-dark h-fit rounded-card p-5">{stepper}</div>
        <div className="card p-6 sm:p-8">{form}</div>
      </div>
    </div>
  );
}

function Progress({ index, total }: { index: number; total: number }) {
  return (
    <div className="mb-8">
      <p className="text-label font-medium text-brand">
        Step {index + 1} of {total}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-subtle" aria-hidden="true">
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-500 ease-standard"
          style={{ width: `${((index + 1) / total) * 100}%` }}
        />
      </div>
    </div>
  );
}

/** Full-screen first-run layout: dark side panel with the steps, the form on the right. */
function SetupLayout({
  stepper,
  form,
  onSample,
}: {
  stepper: ReactNode;
  form: ReactNode;
  onSample: () => void;
}) {
  const router = useRouter();
  return (
    <div className="app-canvas grid min-h-screen gap-3 p-3 lg:grid-cols-[360px_1fr]">
      <aside className="card-dark flex flex-col justify-between rounded-[28px] p-7 lg:p-9">
        <div>
          <div className="flex items-center gap-2.5">
            <Logo className="h-9 w-9 text-white" />
            <span className="text-xl font-semibold tracking-tight">AirWise</span>
          </div>
          <h1 className="mt-10 text-[30px] font-semibold leading-tight tracking-tight">
            Let&apos;s set up your household
          </h1>
          <p className="mt-2 text-white/75">
            Four quick steps, about a minute. Your answers stay private and shape every number in your plan.
          </p>
          <div className="mt-8">{stepper}</div>
        </div>
        <p className="mt-8 text-caption text-white/70">
          Just looking?{" "}
          <button
            type="button"
            onClick={() => {
              onSample();
              router.push("/");
            }}
            className="font-medium text-white underline underline-offset-2"
          >
            Try with a sample family
          </button>
        </p>
      </aside>
      <main id="main" className="panel px-5 py-8 sm:px-10 lg:px-16 lg:py-14">
        <div className="mx-auto max-w-2xl">{form}</div>
      </main>
    </div>
  );
}
