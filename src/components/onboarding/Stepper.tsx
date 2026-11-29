"use client";

import { Check, Home, MapPin, Route, Users } from "lucide-react";
import type { StepId } from "@/lib/profile/wizard";

export const STEP_META: Record<StepId, { title: string; icon: typeof MapPin }> = {
  where: { title: "Where you live", icon: MapPin },
  who: { title: "Who lives with you", icon: Users },
  home: { title: "Your home", icon: Home },
  travel: { title: "Getting around", icon: Route },
};

type StepState = "done" | "current" | "todo";

function stepState(i: number, index: number): StepState {
  if (i < index) return "done";
  return i === index ? "current" : "todo";
}

const DOT_STYLE: Record<StepState, string> = {
  current: "bg-white text-brand-strong",
  done: "bg-white/25",
  todo: "bg-white/10",
};

/** The list of setup steps on the dark side panel. Done steps (or any step, when editing) can be opened. */
export function Stepper({
  steps,
  index,
  allClickable,
  onGo,
}: {
  steps: readonly StepId[];
  index: number;
  allClickable: boolean;
  onGo: (i: number) => void;
}) {
  return (
    <ol className="flex flex-col gap-1" aria-label="Setup steps">
      {steps.map((id, i) => {
        const { title, icon: Icon } = STEP_META[id];
        const state = stepState(i, index);
        const current = state === "current" ? "step" : undefined;
        const inner = (
          <>
            <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${DOT_STYLE[state]}`}>
              {state === "done" ? (
                <Check className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Icon className="h-4 w-4" aria-hidden="true" />
              )}
            </span>
            <span className={state === "todo" ? "text-white/70" : "font-medium"}>{title}</span>
          </>
        );
        return (
          <li key={id}>
            {allClickable || i < index ? (
              <button
                type="button"
                onClick={() => onGo(i)}
                aria-current={current}
                className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left hover:bg-white/10"
              >
                {inner}
              </button>
            ) : (
              <span aria-current={current} className="flex items-center gap-3 px-2 py-2">
                {inner}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}
