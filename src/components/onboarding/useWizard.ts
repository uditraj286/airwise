"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { updateAccountName } from "@/lib/firebase/auth";
import { ProfileSchema, type Profile } from "@/lib/profile/schema";
import { firstProblem, STEP_IDS, validateStep } from "@/lib/profile/wizard";

/** State and actions for the 4-step household wizard: the draft, the current step, validation and saving. */
export function useWizard(initial: Profile, save: (p: Profile) => void) {
  const router = useRouter();
  const [draft, setDraft] = useState<Profile>(initial);
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  /** The step's content gets focus after moving, so screen readers announce the new step. */
  const stepRef = useRef<HTMLDivElement>(null);
  const step = STEP_IDS[index]!;
  const last = index === STEP_IDS.length - 1;

  const go = (next: number): void => {
    setError(null);
    setIndex(next);
    requestAnimationFrame(() => stepRef.current?.focus());
  };

  /** Validate everything, save, rename the account to the main member and open the dashboard. */
  const finish = (): void => {
    const issue = firstProblem(draft);
    if (issue) {
      setIndex(STEP_IDS.indexOf(issue.step));
      setError(issue.problem);
      return;
    }
    const parsed = ProfileSchema.safeParse({ ...draft, sample: undefined });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check the form.");
      return;
    }
    save(parsed.data);
    const main = parsed.data.members[0]?.name;
    if (main) void updateAccountName(main).catch(() => undefined);
    router.push("/");
  };

  const onSubmit = (e: FormEvent): void => {
    e.preventDefault();
    const problem = validateStep(step, draft);
    if (problem) setError(problem);
    else if (last) finish();
    else go(index + 1);
  };

  return { draft, setDraft, index, step, last, error, stepRef, go, finish, onSubmit };
}
