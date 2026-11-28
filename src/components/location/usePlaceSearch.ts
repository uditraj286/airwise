"use client";

import { useEffect, useState } from "react";
import { searchPlaces } from "@/lib/geocodeClient";
import type { Place } from "@/lib/places";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 250;

/**
 * Debounced place search: results for `query` once it has 2+ characters, nearest to `near` first.
 * Reports what happened through `onStatus` (read out by screen readers).
 */
export function usePlaceSearch(
  query: string,
  near: { lat: number; lon: number } | undefined,
  onStatus: (message: string) => void,
) {
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const typed = query.trim().length >= MIN_CHARS;
  const nearLat = near?.lat;
  const nearLon = near?.lon;

  useEffect(() => {
    if (!typed) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      setSearching(true);
      const around = nearLat != null && nearLon != null ? { lat: nearLat, lon: nearLon } : undefined;
      searchPlaces(query, around, ctrl.signal)
        .then((data) => {
          if (ctrl.signal.aborted) return;
          setResults(data);
          onStatus(
            data.length
              ? `${data.length} places found. Use the arrow keys to choose.`
              : `No places match “${query.trim()}”. Check the spelling or try a nearby city.`,
          );
        })
        .catch(() => {
          if (!ctrl.signal.aborted) onStatus("City search is unavailable. Try again or use your location.");
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setSearching(false);
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, typed, nearLat, nearLon, onStatus]);

  return { typed, results: typed ? results : [], searching: typed && searching };
}
