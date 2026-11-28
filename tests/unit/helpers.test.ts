import { fieldErrors, safeNext } from "@/components/auth/useAuthForm";
import {
  dashboardModel,
  dataSourceLabel,
  greeting,
  providerName,
  readingTime,
  stationCountText,
} from "@/lib/dashboard";
import { buildSuggestions, devicePosition, placeName, searchPlaces, tidyPlace } from "@/lib/geocodeClient";
import { POPULAR_CITIES } from "@/lib/places";
import { DEMO_PROFILE } from "@/lib/profile/schema";
import { air, NOW } from "../fixtures";

afterEach(() => vi.unstubAllGlobals());

describe("sign-in helpers", () => {
  it("keeps the first message per field", () => {
    expect(
      fieldErrors([
        { path: ["email"], message: "Enter a valid email address." },
        { path: ["email"], message: "second" },
        { path: ["password"], message: "Use at least 8 characters." },
      ]),
    ).toEqual({ email: "Enter a valid email address.", password: "Use at least 8 characters." });
  });

  it("only returns to same-site pages after sign-in", () => {
    expect(safeNext("/plan")).toBe("/plan");
    expect(safeNext(null)).toBe("/");
    expect(safeNext("https://evil.example")).toBe("/");
    expect(safeNext("//evil.example")).toBe("/");
  });
});

describe("location helpers", () => {
  it("shows results while typing, otherwise recent places then popular cities", () => {
    const home = { name: "Bihta, Patna, Bihar, India", lat: 25.56, lon: 84.87 };
    expect(buildSuggestions(true, [home], [])).toEqual([{ place: home, kind: "result" }]);
    const idle = buildSuggestions(false, [], [home, POPULAR_CITIES[0]!]);
    expect(idle[0]).toEqual({ place: home, kind: "recent" });
    expect(idle.filter((s) => s.kind === "popular").map((s) => s.place.name)).not.toContain(
      POPULAR_CITIES[0]!.name,
    );
    expect(idle.filter((s) => s.kind === "popular")).toHaveLength(6);
  });

  it("stores tidy places", () => {
    expect(tidyPlace({ name: `  ${"x".repeat(90)} `, lat: 25.123456, lon: 84.987654 })).toEqual({
      name: "x".repeat(80),
      lat: 25.1235,
      lon: 84.9877,
    });
  });

  it("searches nearest-first with rounded coordinates", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify([])));
    vi.stubGlobal("fetch", fetchMock);
    await searchPlaces(" Raghopur ", { lat: 25.5612, lon: 84.8701 });
    expect(String((fetchMock.mock.calls[0] as unknown as [string])[0])).toBe(
      "/api/geocode?q=Raghopur&near=25.56,84.87",
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 502 })),
    );
    await expect(searchPlaces("x", undefined)).rejects.toThrow(/unavailable/);
  });

  it("names coordinates, or returns null when the lookup fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ name: "Bihta, Patna" }))),
    );
    expect(await placeName(25.5612, 84.8701)).toBe("Bihta, Patna");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status: 500 })),
    );
    expect(await placeName(1, 1)).toBeNull();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new Error("offline"))),
    );
    expect(await placeName(1, 1)).toBeNull();
  });

  it("explains when the browser can't share a location", async () => {
    vi.stubGlobal("navigator", {});
    await expect(devicePosition()).rejects.toThrow(/not available/);
    vi.stubGlobal("navigator", {
      geolocation: { getCurrentPosition: (_ok: unknown, fail: () => void) => fail() },
    });
    await expect(devicePosition()).rejects.toThrow(/Allow location access/);
    vi.stubGlobal("navigator", {
      geolocation: {
        getCurrentPosition: (ok: (p: { coords: { latitude: number; longitude: number } }) => void) =>
          ok({ coords: { latitude: 25.561234, longitude: 84.870199 } }),
      },
    });
    await expect(devicePosition()).resolves.toEqual({ lat: 25.5612, lon: 84.8702 });
  });
});

describe("dashboard model", () => {
  it("counts planned and done steps and what they achieve", () => {
    const model = dashboardModel(DEMO_PROFILE, air(), null, [], NOW);
    expect(model.plannedIds).toHaveLength(5);
    expect(model.doneIds).toHaveLength(0);
    expect(model.potential.exposureReductionPct).toBeGreaterThan(0);
    expect(model.achieved.exposureReductionPct).toBe(0);
    const doneOne = dashboardModel(DEMO_PROFILE, air(), null, [model.plannedIds[0]!], NOW);
    expect(doneOne.doneIds).toEqual([model.plannedIds[0]]);
    expect(doneOne.achieved.exposureReductionPct).toBeGreaterThan(0);
    expect(model.outlook.goOut).not.toBeNull();
    expect(model.later).toBe(0);
  });

  it("labels the greeting, provider and data source in plain words", () => {
    expect([greeting(3), greeting(9), greeting(14), greeting(19)]).toEqual([
      "Good evening",
      "Good morning",
      "Good afternoon",
      "Good evening",
    ]);
    expect(providerName(true, "open-meteo")).toBe("CPCB station · India API");
    expect(providerName(false, "google")).toBe("Google Maps");
    expect(providerName(false, "open-meteo")).toBe("Open-Meteo");
    expect(providerName(false, "mock")).toBe("Sample data");
    expect(dataSourceLabel("open-meteo")).toBe("Open-Meteo (Copernicus CAMS)");
    expect(dataSourceLabel("google")).toBe("Google Air Quality API");
    expect(dataSourceLabel("mock")).toBe("Sample data");
    expect(stationCountText(81)).toBe("Measured by 81 CPCB stations near you");
    expect(stationCountText(undefined)).toBe("Measured by 1 CPCB station near you");
    expect(readingTime("2026-11-28T13:22:00Z", 19_800)).toMatch(/Nov 28.*6:52/);
  });
});
