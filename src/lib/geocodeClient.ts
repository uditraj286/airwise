import { POPULAR_CITIES, type Place } from "@/lib/places";

/** Browser-side calls to /api/geocode, plus the pure helpers the location picker needs. */

/** Places matching `query`; nearest to `near` first when given (rounded to ~1 km before it leaves the device). */
export async function searchPlaces(
  query: string,
  near: { lat: number; lon: number } | undefined,
  signal?: AbortSignal,
): Promise<Place[]> {
  const nearParam = near ? `&near=${near.lat.toFixed(2)},${near.lon.toFixed(2)}` : "";
  const res = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}${nearParam}`, { signal });
  if (!res.ok) throw new Error("City search is unavailable.");
  return (await res.json()) as Place[];
}

/** Place name for coordinates (rounded to ~110 m), or null when the lookup fails. */
export async function placeName(lat: number, lon: number): Promise<string | null> {
  try {
    const res = await fetch(`/api/geocode?lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    return ((await res.json()) as { name: string | null }).name || null;
  } catch {
    return null;
  }
}

/** The device's position (4 decimals), or an error message the family can act on. */
export function devicePosition(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Location is not available in this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
        }),
      () =>
        reject(new Error("Could not get your location. Allow location access, or type your city instead.")),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    );
  });
}

/** A place as it is stored: name capped at 80 characters, coordinates at 4 decimals. */
export const tidyPlace = (p: Place): Place => ({
  name: p.name.trim().slice(0, 80),
  lat: Number(p.lat.toFixed(4)),
  lon: Number(p.lon.toFixed(4)),
});

export type SuggestionKind = "result" | "recent" | "popular";
export interface Suggestion {
  place: Place;
  kind: SuggestionKind;
}

/** What the dropdown shows: search results while typing, otherwise up to 4 recent places then popular cities. */
export function buildSuggestions(typed: boolean, results: Place[], recent: Place[]): Suggestion[] {
  if (typed) return results.map((place) => ({ place, kind: "result" }));
  const popular = POPULAR_CITIES.filter((c) => !recent.some((r) => r.name === c.name)).slice(0, 6);
  return [
    ...recent.slice(0, 4).map((place): Suggestion => ({ place, kind: "recent" })),
    ...popular.map((place): Suggestion => ({ place, kind: "popular" })),
  ];
}
