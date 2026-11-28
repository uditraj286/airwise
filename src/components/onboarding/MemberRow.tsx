"use client";

import { Trash2 } from "lucide-react";
import { useId } from "react";
import { field, Toggle } from "@/components/onboarding/fields";
import type { Member } from "@/lib/profile/schema";
import type { Condition } from "@/lib/types";

const CONDITIONS: readonly { value: Condition; label: string }[] = [
  { value: "asthma", label: "Asthma" },
  { value: "heart", label: "Heart condition" },
  { value: "copd", label: "COPD / lung disease" },
  { value: "pregnancy", label: "Pregnant" },
  { value: "allergy", label: "Allergies" },
];

const toggle = <T,>(list: readonly T[], item: T): T[] =>
  list.includes(item) ? list.filter((x) => x !== item) : [...list, item];

/** One person in the household: name, age group, health conditions, daily outdoor activity. */
export function MemberRow({
  member,
  onChange,
  onRemove,
  canRemove,
}: {
  member: Member;
  onChange: (m: Member) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const id = useId();
  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_160px_auto]">
        <div>
          <label htmlFor={`${id}-name`} className="text-xs text-muted">
            First name or nickname
          </label>
          <input
            id={`${id}-name`}
            value={member.name}
            maxLength={30}
            onChange={(e) => onChange({ ...member, name: e.target.value })}
            className={field}
            required
          />
        </div>
        <div>
          <label htmlFor={`${id}-age`} className="text-xs text-muted">
            Age group
          </label>
          <select
            id={`${id}-age`}
            value={member.ageGroup}
            onChange={(e) => onChange({ ...member, ageGroup: e.target.value as Member["ageGroup"] })}
            className={field}
          >
            <option value="child">Child (under 14)</option>
            <option value="adult">Adult</option>
            <option value="senior">Senior (60+)</option>
          </select>
        </div>
        <div className="flex items-end">
          {canRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="rounded-xl p-2 text-muted hover:bg-subtle hover:text-bad"
              aria-label={`Remove ${member.name || "member"}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
      <fieldset className="mt-3">
        <legend className="text-xs text-muted">Health conditions (optional)</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {CONDITIONS.map((c) => {
            const on = member.conditions.includes(c.value);
            return (
              <label key={c.value} className={`chip cursor-pointer ${on ? "border-brand bg-brand/10" : ""}`}>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => onChange({ ...member, conditions: toggle(member.conditions, c.value) })}
                />
                {c.label}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-3">
        <Toggle
          label="Goes outdoors daily (walk, play, sport)"
          checked={member.outdoorActivity}
          onChange={(v) => onChange({ ...member, outdoorActivity: v })}
        />
      </div>
    </div>
  );
}
