"use client";

import { dataSourceLabel, providerName, readingTime } from "@/lib/dashboard";
import type { LiveAir } from "@/lib/airContext";
import type { AirSnapshot, StationReading } from "@/lib/types";

const IST_SECONDS = 19_800;

/** When the reading was taken, by whom, and when AirWise last checked; plus the data-source footnote. */
export function ReadingStrip({
  data,
  station,
  outdated,
  air,
}: {
  data: AirSnapshot;
  station: StationReading | undefined;
  outdated: boolean;
  air: Pick<LiveAir, "checkedAt" | "refreshing" | "sameReading">;
}) {
  const readingAt = station?.updatedAt ?? data.updatedAt;
  return (
    <>
      <div className="reading-strip">
        <div role="status" className="text-sm text-muted">
          {providerName(Boolean(station), data.source)} ·{" "}
          {outdated ? "Outdated reading from " : "Reading from "}
          <time dateTime={readingAt}>
            {readingTime(readingAt, station ? IST_SECONDS : data.utcOffsetSeconds)}
          </time>{" "}
          local time.
          {station && (
            <span className="block">
              Nearest station: {station.name}, {Math.round(station.distanceKm)} km away
              {station.count && station.count > 1
                ? `, blended with ${station.count - 1} more within 30 km`
                : ""}
              .
              {data.calibration && data.calibration !== 1
                ? ` Forecast adjusted to match them (×${data.calibration}).`
                : ""}
            </span>
          )}
          {air.checkedAt && (
            <>
              {" "}
              Last checked at{" "}
              {new Date(air.checkedAt).toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
                second: "2-digit",
              })}
              .
            </>
          )}
          {air.refreshing && <span className="block">Checking for newer data…</span>}
          {!air.refreshing && !outdated && air.sameReading && (
            <span className="block">No newer reading yet.</span>
          )}
        </div>
      </div>
      <p className="flex flex-wrap items-center gap-x-1 text-caption text-muted">
        Data: {dataSourceLabel(data.source)}
        {data.weather ? " · weather: Open-Meteo" : ""}
        {data.source === "google"
          ? " · Source: Includes air quality data from Google"
          : " · AQI estimated from hourly fine particles and dust"}{" "}
        · checks every minute
      </p>
    </>
  );
}
