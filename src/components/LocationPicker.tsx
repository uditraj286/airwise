"use client";

import { Crosshair, Loader2, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { PlaceRename } from "@/components/location/PlaceRename";
import { SuggestionList } from "@/components/location/SuggestionList";
import { usePlaceSearch } from "@/components/location/usePlaceSearch";
import { buildSuggestions, devicePosition, placeName, tidyPlace } from "@/lib/geocodeClient";
import { rememberPlace, usePlaces, type Place } from "@/lib/places";
import type { Profile } from "@/lib/profile/schema";
import { runInBackground } from "@/lib/async";

/**
 * Location search as an accessible combobox: type a city (results as you type, nearest first; arrow keys + Enter),
 * pick a recent place or a popular city with one tap, or use the device's precise location. The chosen place can
 * be renamed without moving it.
 */
export function LocationPicker({
  value,
  onChange,
}: {
  value?: Profile["location"];
  onChange: (p: Place) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState("");
  const recent = usePlaces();
  const id = useId();
  const listId = `${id}-list`;
  const inputRef = useRef<HTMLInputElement>(null);
  /** Bumped on every choice so a slow GPS lookup can't overwrite a place picked after it started. */
  const selection = useRef(0);
  useEffect(
    () => () => {
      selection.current += 1;
    },
    [],
  );

  const { typed, results, searching } = usePlaceSearch(query, value, setStatus);
  const suggestions = buildSuggestions(typed, results, recent);
  const showList = open && suggestions.length > 0;
  // The first result is highlighted once results arrive, until the family moves with the arrow keys.
  const highlighted = active < 0 && typed && results.length > 0 ? 0 : active;

  /** Save a place as the household's location and remember it for next time. */
  const commit = (place: Place, message?: string): void => {
    const tidy = tidyPlace(place);
    onChange(tidy);
    rememberPlace(tidy);
    if (message) setStatus(message);
  };

  const choose = (place: Place): void => {
    selection.current += 1;
    setQuery("");
    setOpen(false);
    setActive(-1);
    commit(place, `Location set to ${tidyPlace(place).name}.`);
  };

  const locate = async (): Promise<void> => {
    const request = ++selection.current;
    setStatus("Finding you…");
    try {
      const { lat, lon } = await devicePosition();
      // Coordinates alone are enough for the air data, so a failed name lookup still sets the location.
      const name = (await placeName(lat, lon)) ?? "My location";
      if (selection.current === request)
        commit({ name, lat, lon }, `Location set to ${name}. Not the right name? Choose Rename.`);
    } catch (err) {
      if (selection.current === request) setStatus((err as Error).message);
    }
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>): void => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive(Math.min(suggestions.length - 1, highlighted + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive(Math.max(0, highlighted - 1));
    } else if (e.key === "Enter") {
      const pick = suggestions[highlighted >= 0 ? highlighted : 0];
      if (showList && pick) {
        e.preventDefault();
        choose(pick.place);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div>
      {value && <PlaceRename value={value} onRename={(p) => commit(p)} onStatus={setStatus} />}
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor={id} className="sr-only">
            Search for your city or area
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id={id}
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showList && highlighted >= 0 ? `${listId}-${highlighted}` : undefined}
            autoComplete="off"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
              setActive(-1);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            onKeyDown={onKey}
            placeholder="Type your city or area, e.g. Lucknow"
            className="w-full rounded-xl border border-line bg-surface py-3 pl-10 pr-10 text-[15px] focus:border-brand focus:outline-none"
          />
          {searching ? (
            <Loader2
              className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted"
              aria-hidden="true"
            />
          ) : (
            query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-subtle"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          )}
          {showList && (
            <SuggestionList
              id={listId}
              suggestions={suggestions}
              typed={typed}
              query={query}
              active={highlighted}
              onHover={setActive}
              onPick={choose}
            />
          )}
        </div>
        <button
          type="button"
          onClick={() => runInBackground(locate())}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-[15px] font-medium hover:border-brand hover:text-brand"
        >
          <Crosshair className="h-4 w-4" aria-hidden="true" />
          Use precise location
        </button>
      </div>
      <p className="mt-2 text-caption text-muted">
        Tip: start typing and pick from the list, or tap “Use precise location”. Your precise location stays
        on this device; account sync saves an approximate one.
      </p>
      <p className="mt-1 text-caption text-muted" role="status" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
