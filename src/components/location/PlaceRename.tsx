"use client";

import { Check, MapPin, Pencil } from "lucide-react";
import { useId, useState } from "react";
import type { Place } from "@/lib/places";

/**
 * Shows the current place with a Rename button. Renaming changes only the label the family sees; the coordinates
 * (and so the air readings) stay the same. Useful where map data names the next village.
 */
export function PlaceRename({
  value,
  onRename,
  onStatus,
}: {
  value: Place;
  onRename: (place: Place) => void;
  onStatus: (message: string) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  if (draft === null) {
    return (
      <p className="flex flex-wrap items-center gap-2 text-[15px]">
        <MapPin className="h-4 w-4 text-brand" aria-hidden="true" />
        <span className="min-w-0">
          Current location: <strong className="font-semibold">{value.name}</strong>
        </span>
        <button
          type="button"
          onClick={() => setDraft(value.name)}
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption font-medium text-brand hover:bg-brand/10"
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          Rename
        </button>
      </p>
    );
  }

  return (
    <form
      className="flex flex-col gap-2 sm:flex-row sm:items-center"
      onSubmit={(e) => {
        e.preventDefault();
        const name = draft.trim().slice(0, 80);
        if (name.length < 2) return onStatus("Enter at least 2 letters for the place name.");
        onRename({ ...value, name });
        setDraft(null);
        onStatus(`Place renamed to ${name}. Air readings still use your exact position.`);
      }}
    >
      <label htmlFor={`${id}-rename`} className="text-label font-medium">
        Place name
      </label>
      <input
        id={`${id}-rename`}
        type="text"
        value={draft}
        maxLength={80}
        autoFocus
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setDraft(null)}
        placeholder="e.g. Raghopur, Bihta"
        className="min-w-0 flex-1 rounded-xl border border-line bg-surface px-3.5 py-2 text-[15px] focus:border-brand focus:outline-none"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-label font-medium text-onbrand hover:bg-brand-strong"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          Save name
        </button>
        <button
          type="button"
          onClick={() => setDraft(null)}
          className="rounded-full px-3 py-2 text-label text-muted hover:bg-subtle"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
