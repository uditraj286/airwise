import { slotOfHour } from "@/lib/ai/fallback";
import { householdTier } from "@/lib/air/activities";
import { runInBackground } from "@/lib/async";
import { greeting } from "@/lib/dashboard";
import { friendlyCloudError } from "@/lib/firebase/errors";
import { cityKey } from "@/lib/firebase/repo";
import { PlainTextStream, toPlainText } from "@/lib/ai/plainText";
import { DEMO_PROFILE } from "@/lib/profile/schema";

describe("helpers split out for readability", () => {
  it("names the part of the day for every hour", () => {
    expect([0, 11, 12, 16, 17, 20, 21, 23].map(slotOfHour)).toEqual([
      "morning",
      "morning",
      "afternoon",
      "afternoon",
      "evening",
      "evening",
      "night",
      "night",
    ]);
    expect([4, 5, 11, 12, 16, 17].map(greeting)).toEqual([
      "Good evening",
      "Good morning",
      "Good morning",
      "Good afternoon",
      "Good afternoon",
      "Good evening",
    ]);
  });

  it("protects the most vulnerable person in the household", () => {
    const [priya, , aarav, meera] = DEMO_PROFILE.members;
    expect(householdTier([priya!])).toBe("standard");
    expect(householdTier([priya!, meera!])).toBe("elevated");
    expect(householdTier(DEMO_PROFILE.members)).toBe("high");
    expect(householdTier([aarav!])).toBe("high");
  });

  it("explains every Firebase error code in its group, and passes others through", () => {
    for (const code of ["auth/invalid-credential", "auth/wrong-password", "auth/user-not-found"])
      expect(friendlyCloudError({ code })).toMatch(/don't match/);
    expect(friendlyCloudError({ code: "auth/weak-password" })).toMatch(/stronger password/);
    expect(friendlyCloudError({})).toBe("Unknown error");
  });

  it("makes safe Firestore keys from city names", () => {
    expect(cityKey("  New Delhi, India")).toBe("new-delhi");
    expect(cityKey("!!!")).toBe("unknown");
    expect(cityKey("--Patna--")).toBe("patna");
  });

  it("strips markdown in linear time, even on hostile input", () => {
    const hostile = "[" + "a".repeat(50_000) + "](" + "(".repeat(50_000);
    const started = performance.now();
    toPlainText(hostile);
    expect(performance.now() - started).toBeLessThan(500);
    expect(toPlainText("see [the guide](https://x.y) and _this_")).toBe("see the guide and this");
    const s = new PlainTextStream();
    expect(s.push("- ")).toBe(""); // could still become a bullet
    expect(s.push("wear a mask outdoors today please ")).toBe("• wear a mask outdoors today please ");
    expect(s.flush()).toBe("");
  });

  it("logs, instead of throwing, when a background task fails", async () => {
    const failing = Promise.reject(new Error("offline"));
    expect(() => runInBackground(failing)).not.toThrow();
    await expect(failing).rejects.toThrow("offline");
  });
});
