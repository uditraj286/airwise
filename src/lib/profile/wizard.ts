import { DEMO_PROFILE, ProfileSchema, type Member, type Profile } from "@/lib/profile/schema";

/** The four steps of household setup, in order. */
export type StepId = "where" | "who" | "home" | "travel";
export const STEP_IDS: readonly StepId[] = ["where", "who", "home", "travel"];
export const MAX_MEMBERS = 8;

/** Check one wizard step; returns a plain-language problem or null. */
export function validateStep(step: StepId, draft: Profile): string | null {
  switch (step) {
    case "where":
      return draft.locationConfirmed === false
        ? "Choose your city or share your location to continue."
        : null;
    case "who": {
      if (draft.members.some((m) => !m.name.trim())) return "Give everyone a name or nickname.";
      const r = ProfileSchema.shape.members.safeParse(draft.members);
      return r.success ? null : "Please check the people in your household.";
    }
    case "home":
      return ProfileSchema.shape.home.safeParse(draft.home).success
        ? null
        : "Please check the bedroom size and purifier number.";
    case "travel":
      return ProfileSchema.shape.commute.safeParse(draft.commute).success
        ? null
        : "Please check the distance and days per week.";
  }
}

/** The first step with a problem, or null when the whole household is valid. */
export function firstProblem(draft: Profile): { step: StepId; problem: string } | null {
  for (const step of STEP_IDS) {
    const problem = validateStep(step, draft);
    if (problem) return { step, problem };
  }
  return null;
}

/** First-time draft: the account holder (or an empty name) and no city yet. */
export function freshDraft(base: Profile, isDemo: boolean): Profile {
  if (!isDemo) return { ...base, sample: undefined };
  const first = base.members.length === 1 ? base.members[0] : undefined;
  return {
    ...DEMO_PROFILE,
    locationConfirmed: false,
    sample: undefined,
    members: [
      { id: "me", name: first?.name ?? "", ageGroup: "adult", conditions: [], outdoorActivity: true },
    ],
    home: { ...DEMO_PROFILE.home, usesIncenseOrCoils: false },
    language: base.language,
  };
}

/** A blank family member with a unique id. */
export function newMember(now: number = Date.now()): Member {
  return { id: `m-${now.toString(36)}`, name: "", ageGroup: "adult", conditions: [], outdoorActivity: false };
}
