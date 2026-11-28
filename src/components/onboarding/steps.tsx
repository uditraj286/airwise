"use client";

import { Plus } from "lucide-react";
import { LocationPicker } from "@/components/LocationPicker";
import { MemberRow } from "@/components/onboarding/MemberRow";
import { Fieldset, LabeledSelect, NumberField, Toggle } from "@/components/onboarding/fields";
import type { Profile } from "@/lib/profile/schema";
import { MAX_MEMBERS, newMember } from "@/lib/profile/wizard";

/** Every step edits the draft household through this one callback. */
export interface StepProps {
  draft: Profile;
  onChange: (next: Profile) => void;
}

const STOVES: readonly { value: Profile["home"]["stove"]; label: string }[] = [
  { value: "lpg", label: "LPG / piped gas" },
  { value: "induction", label: "Induction / electric" },
  { value: "kerosene", label: "Kerosene" },
  { value: "biomass", label: "Wood / coal / chulha" },
];

const COMMUTES: readonly { value: Profile["commute"]["mode"]; label: string }[] = [
  { value: "car", label: "Car" },
  { value: "two_wheeler", label: "Scooter / bike" },
  { value: "bus", label: "Bus" },
  { value: "metro", label: "Metro" },
  { value: "walk_cycle", label: "Walk / cycle" },
  { value: "wfh", label: "Work from home" },
];

export function WhereStep({ draft, onChange }: StepProps) {
  return (
    <Fieldset
      legend="Where do you live?"
      hint="We use it for live air readings and the hour-by-hour forecast. It is rounded to about 1 km."
    >
      <LocationPicker
        value={draft.locationConfirmed === false ? undefined : draft.location}
        onChange={(location) => onChange({ ...draft, location, locationConfirmed: true })}
      />
    </Fieldset>
  );
}

export function WhoStep({ draft, onChange }: StepProps) {
  const setMembers = (members: Profile["members"]): void => onChange({ ...draft, members });
  return (
    <Fieldset
      legend="Who lives with you?"
      hint="Children, elders and anyone with heart or lung problems get extra protection in the plan."
    >
      {draft.members.map((m, i) => (
        <MemberRow
          key={m.id}
          member={m}
          canRemove={draft.members.length > 1}
          onChange={(next) => setMembers(draft.members.map((x, j) => (j === i ? next : x)))}
          onRemove={() => setMembers(draft.members.filter((_, j) => j !== i))}
        />
      ))}
      {draft.members.length < MAX_MEMBERS && (
        <button
          type="button"
          onClick={() => setMembers([...draft.members, newMember()])}
          className="inline-flex items-center gap-2 rounded-full border border-dashed border-brand/50 px-4 py-2 text-label font-medium text-brand hover:bg-brand/5"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add family member
        </button>
      )}
    </Fieldset>
  );
}

export function HomeStep({ draft, onChange }: StepProps) {
  const setHome = (patch: Partial<Profile["home"]>): void =>
    onChange({ ...draft, home: { ...draft.home, ...patch } });
  return (
    <Fieldset
      legend="Your home"
      hint="Indoor smoke from cooking and coils can matter as much as the air outside."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <LabeledSelect
          id="stove"
          label="Main cooking fuel"
          value={draft.home.stove}
          options={STOVES}
          onChange={(stove) => setHome({ stove })}
        />
        <NumberField
          id="volume"
          label="Bedroom size in cubic metres (a 3 × 4 m room is about 36)"
          value={draft.home.bedroomVolumeM3}
          min={10}
          max={200}
          onChange={(bedroomVolumeM3) => setHome({ bedroomVolumeM3 })}
        />
      </div>
      <Toggle
        label="We own an air purifier"
        checked={draft.home.hasPurifier}
        onChange={(hasPurifier) => setHome({ hasPurifier })}
      />
      {draft.home.hasPurifier && (
        <NumberField
          id="cadr"
          label="Clean air delivered each hour, in cubic metres. Look for “CADR” on the box. Leave 250 if unsure."
          value={draft.home.purifierCadrM3h}
          min={0}
          max={1500}
          onChange={(purifierCadrM3h) => setHome({ purifierCadrM3h })}
        />
      )}
      <Toggle
        label="We use incense, agarbatti or mosquito coils in the evening"
        checked={draft.home.usesIncenseOrCoils}
        onChange={(usesIncenseOrCoils) => setHome({ usesIncenseOrCoils })}
      />
      <Toggle
        label="We sometimes burn leaves or waste"
        checked={draft.habits.burnsLeavesOrWaste}
        onChange={(burnsLeavesOrWaste) => onChange({ ...draft, habits: { burnsLeavesOrWaste } })}
      />
    </Fieldset>
  );
}

export function TravelStep({ draft, onChange }: StepProps) {
  const setCommute = (patch: Partial<Profile["commute"]>): void =>
    onChange({ ...draft, commute: { ...draft.commute, ...patch } });
  return (
    <Fieldset legend="Getting around" hint="For whoever travels to work or college most days.">
      <div className="grid gap-4 sm:grid-cols-3">
        <LabeledSelect
          id="mode"
          label="Usual way to travel"
          value={draft.commute.mode}
          options={COMMUTES}
          onChange={(mode) => setCommute({ mode })}
        />
        <NumberField
          id="km"
          label="One-way distance in kilometres"
          value={draft.commute.oneWayKm}
          min={0}
          max={100}
          onChange={(oneWayKm) => setCommute({ oneWayKm })}
        />
        <NumberField
          id="days"
          label="Days per week"
          value={draft.commute.daysPerWeek}
          min={0}
          max={7}
          integer
          onChange={(daysPerWeek) => setCommute({ daysPerWeek })}
        />
      </div>
    </Fieldset>
  );
}
