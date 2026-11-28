"use client";

import { Clock, MapPin } from "lucide-react";
import type { Suggestion } from "@/lib/geocodeClient";
import type { Place } from "@/lib/places";

/** Bold the part of a place name that matches what was typed. */
export function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim().toLowerCase();
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="bg-transparent font-semibold text-ink">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

const heading = "px-3 pb-1 pt-2 text-caption font-medium uppercase tracking-wider text-muted";

/** The combobox's listbox: search results, or recent places and popular cities with group headings. */
export function SuggestionList({
  id,
  suggestions,
  typed,
  query,
  active,
  onHover,
  onPick,
}: {
  id: string;
  suggestions: Suggestion[];
  typed: boolean;
  query: string;
  active: number;
  onHover: (i: number) => void;
  onPick: (place: Place) => void;
}) {
  const hasRecent = suggestions.some((s) => s.kind === "recent");
  return (
    <ul
      id={id}
      role="listbox"
      aria-label={typed ? "Matching places" : "Suggested places"}
      className="card animate-in absolute inset-x-0 top-full z-30 mt-2 max-h-80 overflow-y-auto p-1.5"
    >
      {!typed && hasRecent && (
        <li role="presentation" className={heading}>
          Recent
        </li>
      )}
      {suggestions.map(({ place, kind }, i) => (
        <li key={`${kind}-${place.lat},${place.lon}`} role="presentation">
          {kind === "popular" && suggestions[i - 1]?.kind !== "popular" && (
            <p className={heading}>Popular cities</p>
          )}
          <div
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(place)}
            onMouseEnter={() => onHover(i)}
            className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] ${i === active ? "bg-brand/10" : ""}`}
          >
            {kind === "recent" ? (
              <Clock className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            ) : (
              <MapPin className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
            )}
            <span className="min-w-0 truncate">
              <Highlight text={place.name} query={query} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
