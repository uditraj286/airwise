"use client";

import { useState, type ReactNode } from "react";

/** Shared input style for the setup forms. */
export const field =
  "w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[15px] focus:border-brand focus:outline-none";

export function Fieldset({ legend, hint, children }: { legend: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset>
      <legend className="text-[26px] font-semibold tracking-tight">{legend}</legend>
      {hint && <p className="mt-1 text-[15px] text-muted">{hint}</p>}
      <div className="mt-6 space-y-4">{children}</div>
    </fieldset>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 text-sm">
      {label}
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 accent-[rgb(var(--brand))]"
      />
    </label>
  );
}

export function LabeledSelect<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-label text-muted">
        {label}
      </label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value as T)} className={field}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Number input that can be cleared while typing. The text is kept as typed and the number is reported only when it
 * parses, so clearing "10" and typing "12" gives 12 (not "1012" from snapping back to a default). On blur an empty
 * box shows the last valid number again.
 */
export function NumberField({
  id,
  label,
  value,
  min,
  max,
  integer = false,
  onChange,
}: {
  id: string;
  label: ReactNode;
  value: number;
  min: number;
  max: number;
  integer?: boolean;
  onChange: (v: number) => void;
}) {
  const [text, setText] = useState(String(value));
  return (
    <div>
      <label htmlFor={id} className="text-label text-muted">
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode={integer ? "numeric" : "decimal"}
        min={min}
        max={max}
        step={integer ? 1 : "any"}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          const n = parseNumber(e.target.value, integer);
          if (n !== null) onChange(n);
        }}
        onBlur={() => {
          if (parseNumber(text, integer) === null) setText(String(value));
        }}
        className={field}
      />
    </div>
  );
}

/** The number in `text`, or null when it is empty or not a number. */
export function parseNumber(text: string, integer = false): number | null {
  if (text.trim() === "") return null;
  const n = Number(text);
  if (!Number.isFinite(n)) return null;
  return integer ? Math.round(n) : n;
}
