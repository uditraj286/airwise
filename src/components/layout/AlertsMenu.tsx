"use client";

import { Activity, Bell, BellRing, CloudSun, TriangleAlert } from "lucide-react";
import { usePopover } from "@/components/ui/usePopover";
import { AQI_BG } from "@/components/ui/aqi";
import { aqiCategory } from "@/lib/air/aqi";
import { liveSummary } from "@/lib/alerts";
import { useLiveAir } from "@/lib/airContext";
import { useAlerts } from "@/lib/useAlerts";
import { runInBackground } from "@/lib/async";

const ALERT_ICON = { clean: CloudSun, worse: TriangleAlert, change: Activity, step: BellRing } as const;
const ALERT_TONE = {
  clean: "text-brand",
  worse: "text-bad",
  change: "text-warn",
  step: "text-brand",
} as const;

/** Today's alerts in a dropdown; works without notification permission. */
export function AlertsMenu() {
  const { alerts, enabled, permission, enable } = useAlerts();
  const air = useLiveAir();
  const live = air.status === "ready" ? liveSummary(air.data) : null;
  const { open, setOpen, ref } = usePopover();
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={alerts.length ? `Alerts, ${alerts.length} new` : "Alerts"}
        className="relative grid h-11 w-11 place-items-center rounded-full bg-surface text-ink shadow-card hover:text-brand"
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        {alerts.length > 0 && (
          <span
            className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-bad ring-2 ring-surface"
            aria-hidden="true"
          />
        )}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Alerts"
          className="card animate-in absolute right-0 z-30 mt-2 w-80 p-2"
        >
          {live && (
            <div className="mb-2 rounded-xl bg-subtle p-3">
              <p className="text-caption text-muted">Live air in {live.place}</p>
              <p className="mt-1 flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${AQI_BG[aqiCategory(live.aqi)]}`}
                  aria-hidden="true"
                />
                <span className="text-[20px] font-semibold tabular-nums">AQI {live.aqi}</span>
                <span className="text-label text-muted">{live.category}</span>
              </p>
              <p className="mt-1 text-caption text-muted">{live.detail}</p>
              <p className="mt-1 text-caption text-muted">
                {live.source} · updated{" "}
                {new Date(live.updatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
              </p>
            </div>
          )}
          <p className="px-2.5 pb-1 pt-1.5 text-label font-semibold">Alerts</p>
          {alerts.length === 0 ? (
            <p className="px-2.5 pb-2 text-label text-muted">
              Nothing urgent. We&apos;ll flag changes in the air, clean-air windows and smog spikes here.
            </p>
          ) : (
            <ul className="space-y-1">
              {alerts.map((a) => {
                const Icon = ALERT_ICON[a.kind];
                return (
                  <li key={a.key} className="flex gap-3 rounded-xl px-2.5 py-2 hover:bg-subtle">
                    <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${ALERT_TONE[a.kind]}`} aria-hidden="true" />
                    <span>
                      <span className="block text-label font-medium">{a.title}</span>
                      <span className="block text-caption text-muted">{a.body}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {permission !== "unsupported" && !enabled && (
            <button
              type="button"
              onClick={() => runInBackground(enable())}
              disabled={permission === "denied"}
              className="mt-2 w-full rounded-xl bg-brand/10 px-3 py-2 text-label font-medium text-brand disabled:opacity-60"
            >
              {permission === "denied"
                ? "Notifications are blocked in your browser"
                : "Send these as notifications"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
