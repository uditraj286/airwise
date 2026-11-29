/**
 * Signed-in, cloud and notification paths: the parts of the UI that depend on Firebase or the browser's
 * Notification API, tested with those services replaced by controllable fakes.
 */
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CloudState } from "@/lib/firebase/status";
import { generatePlan } from "@/lib/ai/plan";
import { alertStore } from "@/lib/useAlerts";
import { profileStore } from "@/lib/profile/store";
import { air, NOW, profile } from "../fixtures";

const fake = vi.hoisted(() => ({
  cloud: { state: "off" } as CloudState,
  configured: false,
  push: vi.fn(),
  params: new URLSearchParams(),
  community: {
    available: true,
    stats: { families: 3, co2KgWeek: 12 } as { families: number; co2KgWeek: number } | null,
    myPledge: null as object | null,
    pledge: vi.fn(async () => undefined),
    withdraw: vi.fn(async () => undefined),
    busy: false,
  },
  auth: {
    signInWithEmail: vi.fn(async () => undefined),
    signUpWithEmail: vi.fn(async () => "created" as const),
    signInWithGoogle: vi.fn(async () => undefined),
    resetPassword: vi.fn(async () => undefined),
    signOutUser: vi.fn(async () => undefined),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: fake.push, replace: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => fake.params,
}));
vi.mock("@/lib/firebase/sync", async (orig) => ({
  ...(await orig<object>()),
  useCloudStatus: () => fake.cloud,
}));
vi.mock("@/lib/firebase/config", async (orig) => ({
  ...(await orig<object>()),
  isFirebaseConfigured: () => fake.configured,
}));
vi.mock("@/lib/firebase/auth", async (orig) => ({ ...(await orig<object>()), ...fake.auth }));
vi.mock("@/lib/firebase/hooks", async (orig) => ({
  ...(await orig<object>()),
  useCommunity: () => fake.community,
}));
vi.mock("@/lib/airContext", () => ({ useLiveAir: () => ({ status: "ready", data: air() }) }));

const { AuthCard } = await import("@/components/auth/AuthCard");
const { AccountMenu } = await import("@/components/layout/AccountMenu");
const { CloudPanel } = await import("@/components/CloudPanel");
const { CommunityCard } = await import("@/components/plan/CommunityCard");
const { ShareButton } = await import("@/components/ShareButton");
const { AlertsMenu } = await import("@/components/layout/AlertsMenu");
const { AlertsWatcher, enableAlerts, disableAlerts } = await import("@/lib/useAlerts");
const { AccountExistsError } = await import("@/lib/firebase/auth");
const { Sidebar } = await import("@/components/layout/Sidebar");
const { Topbar } = await import("@/components/layout/Topbar");
const { SettingsView } = await import("@/components/SettingsView");
const { ReadingStrip } = await import("@/components/dashboard/ReadingStrip");
const { CountdownCard } = await import("@/components/cards/CountdownCard");
const { dayOutlook } = await import("@/lib/air/dayWindows");

const signedIn: CloudState = {
  state: "ready",
  uid: "u1",
  isAnonymous: false,
  email: "priya@example.com",
  name: "Priya",
  lastSyncedAt: NOW.getTime(),
};

beforeEach(() => {
  localStorage.clear();
  profileStore.write(profile());
  fake.cloud = { state: "off" };
  fake.configured = false;
  fake.params = new URLSearchParams();
  fake.push.mockClear();
  Object.values(fake.auth).forEach((f) => f.mockClear());
  fake.community.myPledge = null;
  fake.community.stats = { families: 3, co2KgWeek: 12 };
});
afterEach(() => vi.unstubAllGlobals());

describe("sign in and create account", () => {
  it("signs in and returns to the page the visitor came from", async () => {
    fake.params = new URLSearchParams("next=/plan");
    render(<AuthCard />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Email"), "priya@example.com");
    await user.type(screen.getByLabelText("Password", { exact: true }), "longenough1");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(fake.auth.signInWithEmail).toHaveBeenCalledWith({
      email: "priya@example.com",
      password: "longenough1",
    });
    expect(fake.push).toHaveBeenCalledWith("/plan");
  });

  it("never redirects to another site after sign-in", async () => {
    fake.params = new URLSearchParams("next=//evil.example");
    render(<AuthCard />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Continue with Google" }));
    expect(fake.auth.signInWithGoogle).toHaveBeenCalled();
    expect(fake.push).toHaveBeenCalledWith("/");
  });

  it("moves an existing email to sign-in, keeps the email, and offers a reset link", async () => {
    fake.params = new URLSearchParams("mode=signup");
    fake.auth.signUpWithEmail.mockRejectedValueOnce(new AccountExistsError("priya@example.com"));
    render(<AuthCard />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Your name"), "Priya");
    await user.type(screen.getByLabelText("Email"), "priya@example.com");
    await user.type(screen.getByLabelText("Password", { exact: true }), "longenough1");
    await user.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText(/You already have an account with this email/)).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("priya@example.com");
    expect(screen.getByLabelText("Password", { exact: true })).toHaveValue("");

    fake.auth.signInWithEmail.mockRejectedValueOnce(new Error("That email and password don't match."));
    await user.type(screen.getByLabelText("Password", { exact: true }), "wrongpass1");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/don't match/);
    await user.click(screen.getByRole("button", { name: "Email me a reset link" }));
    expect(fake.auth.resetPassword).toHaveBeenCalledWith("priya@example.com");
    expect(await screen.findByText(/sent a reset link/)).toBeInTheDocument();
  });

  it("shows Google and reset errors next to the form", async () => {
    fake.auth.signInWithGoogle.mockRejectedValueOnce(new Error("Sign-in was cancelled."));
    fake.auth.resetPassword.mockRejectedValueOnce(new Error("Enter a valid email address."));
    render(<AuthCard />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Continue with Google" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sign-in was cancelled.");
    await user.click(screen.getByRole("button", { name: "Forgot password?" }));
    expect(await screen.findByText("Enter a valid email address.")).toBeInTheDocument();
  });

  it("tells a signed-in visitor they're already in", () => {
    fake.cloud = signedIn;
    render(<AuthCard />);
    expect(screen.getByRole("heading", { name: "You're signed in" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Go to your dashboard/ })).toHaveAttribute("href", "/");
  });
});

describe("account menu and cloud panel", () => {
  it("offers sign-in to guests and sign-out to account holders", async () => {
    fake.configured = true;
    const user = userEvent.setup();
    const { unmount } = render(<AccountMenu fallbackInitial="Priya" />);
    await user.click(screen.getByRole("button", { name: "Account: Guest" }));
    expect(screen.getByRole("menuitem", { name: /Sign in/ })).toBeInTheDocument();
    unmount();

    fake.cloud = signedIn;
    render(<AccountMenu fallbackInitial="Priya" />);
    await user.click(screen.getByRole("button", { name: /Account: Priya/ }));
    await user.click(screen.getByRole("menuitem", { name: /Sign out/ }));
    expect(fake.auth.signOutUser).toHaveBeenCalled();
  });

  it("describes each sync state in words", async () => {
    const { rerender } = render(<CloudPanel />);
    expect(screen.getByRole("status")).toHaveTextContent(/Not configured/);
    fake.configured = true;
    fake.cloud = { state: "connecting" };
    rerender(<CloudPanel />);
    expect(screen.getByRole("status")).toHaveTextContent("Connecting");
    fake.cloud = { state: "error", message: "offline" };
    rerender(<CloudPanel />);
    expect(screen.getByRole("status")).toHaveTextContent("Could not connect: offline");
    fake.cloud = { ...signedIn, isAnonymous: true };
    rerender(<CloudPanel />);
    expect(screen.getByRole("link", { name: /Create an account/ })).toHaveAttribute(
      "href",
      "/login?mode=signup",
    );
    fake.cloud = signedIn;
    fake.auth.signOutUser.mockRejectedValueOnce(new Error("Network down"));
    rerender(<CloudPanel />);
    expect(screen.getByRole("status")).toHaveTextContent("signed in as priya@example.com");
    await userEvent.setup().click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Network down");
  });
});

describe("community card", () => {
  it("shows the city's pledges, pledges and withdraws, and copies a message for the group", async () => {
    const plan = await generatePlan(profile(), air(), NOW);
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    const { rerender } = render(<CommunityCard plan={plan} />);
    expect(screen.getByText(/families in New Delhi/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Pledge our/ }));
    expect(fake.community.pledge).toHaveBeenCalled();

    fake.community.myPledge = { city: "New Delhi" };
    fake.community.withdraw.mockRejectedValueOnce(new Error("Permission denied"));
    rerender(<CommunityCard plan={plan} />);
    await user.click(screen.getByRole("button", { name: /Pledged/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Permission denied");

    await user.click(screen.getByRole("button", { name: /Copy a message/ }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("3 families in New Delhi"));
    expect(await screen.findByText("Message copied to clipboard")).toBeInTheDocument();
  });
});

describe("share today", () => {
  it("copies the family summary when there is no share sheet", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText");
    render(<ShareButton />);
    await user.click(screen.getByRole("button", { name: /Share today/ }));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/New Delhi/));
    expect(await screen.findByText(/Copied/)).toBeInTheDocument();
  });
});

describe("smog alerts", () => {
  class FakeNotification {
    static permission: NotificationPermission = "default";
    static requestPermission = vi.fn(async () => {
      FakeNotification.permission = "granted";
      return "granted" as NotificationPermission;
    });
    static sent: string[] = [];
    onclick: (() => void) | null = null;
    constructor(title: string) {
      FakeNotification.sent.push(title);
    }
  }
  beforeEach(() => {
    FakeNotification.permission = "default";
    FakeNotification.sent = [];
    vi.stubGlobal("Notification", FakeNotification);
  });

  it("asks once, then remembers the choice; turning off keeps the history", async () => {
    expect(await enableAlerts()).toBe("granted");
    expect(FakeNotification.requestPermission).toHaveBeenCalledTimes(1);
    expect(alertStore.read()?.enabled).toBe(true);
    disableAlerts();
    expect(alertStore.read()?.enabled).toBe(false);
    vi.stubGlobal("Notification", undefined);
    expect(await enableAlerts()).toBe("unsupported");
  });

  it("lists live air in the bell menu and can switch notifications on", async () => {
    render(<AlertsMenu />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /^Alerts/ }));
    expect(screen.getByText(/Live air in New Delhi/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Send these as notifications" }));
    expect(FakeNotification.requestPermission).toHaveBeenCalled();
  });

  it("explains when the browser blocks notifications", async () => {
    FakeNotification.permission = "denied";
    render(<AlertsMenu />);
    await userEvent.setup().click(screen.getByRole("button", { name: /^Alerts/ }));
    expect(screen.getByRole("button", { name: /blocked in your browser/ })).toBeDisabled();
  });

  it("sends each new alert once while the app is open", async () => {
    vi.useFakeTimers({ now: new Date("2026-11-18T07:20:00.000Z"), toFake: ["Date"] });
    FakeNotification.permission = "granted";
    alertStore.write({ enabled: true, date: "2000-01-01", seen: [] });
    const { rerender } = render(<AlertsWatcher />);
    await waitFor(() => expect(alertStore.read()?.seen.length).toBeGreaterThan(0));
    const sent = FakeNotification.sent.length;
    expect(sent).toBeGreaterThan(0);
    rerender(<AlertsWatcher />);
    expect(FakeNotification.sent).toHaveLength(sent);
    vi.useRealTimers();
  });
});

describe("signed-in chrome", () => {
  it("sidebar offers sign-in to guests and signs account holders out to the welcome page", async () => {
    fake.configured = true;
    const user = userEvent.setup();
    const onNavigate = vi.fn();
    const { unmount } = render(<Sidebar onNavigate={onNavigate} />);
    expect(screen.getByRole("link", { name: /Sign in/ })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: /Dashboard/ })).toHaveAttribute("aria-current", "page");
    unmount();
    fake.cloud = signedIn;
    render(<Sidebar onNavigate={onNavigate} />);
    await user.click(screen.getByRole("button", { name: /Sign out/ }));
    expect(fake.auth.signOutUser).toHaveBeenCalled();
    await waitFor(() => expect(fake.push).toHaveBeenCalledWith("/login"));
    expect(onNavigate).toHaveBeenCalled();
  });

  it("top bar shows the household's main member and the account email", () => {
    fake.cloud = signedIn;
    render(<Topbar onMenu={() => undefined} />);
    expect(screen.getByText("priya@example.com")).toBeInTheDocument();
    expect(screen.getAllByText(profile().members[0]!.name).length).toBeGreaterThan(0);
  });

  it("settings can clear the saved location and delete all data", async () => {
    fake.configured = true;
    fake.cloud = signedIn;
    const user = userEvent.setup();
    render(<SettingsView />);
    await user.click(screen.getByRole("button", { name: "Clear saved location" }));
    expect(profileStore.read()?.locationConfirmed).toBe(false);
    await user.click(screen.getByRole("button", { name: /Delete/ }));
    await waitFor(() => expect(profileStore.read()).toBeNull());
  });
});

describe("reading details", () => {
  it("names the station, the blend and the calibration, and says when nothing changed", () => {
    const data = { ...air(), calibration: 1.2 };
    const station = {
      name: "Anand Vihar",
      aqi: 320,
      pm25: 140,
      distanceKm: 3.4,
      updatedAt: "2026-11-18T04:00:00.000Z",
      count: 3,
    };
    const { rerender } = render(
      <ReadingStrip
        data={data}
        station={station}
        outdated={false}
        air={{ checkedAt: NOW.getTime(), refreshing: false, sameReading: true }}
      />,
    );
    const status = screen.getAllByRole("status")[0]!;
    expect(status).toHaveTextContent(/CPCB station/);
    expect(status).toHaveTextContent(/Anand Vihar, 3 km away, blended with 2 more within 30 km/);
    expect(status).toHaveTextContent(/adjusted to match them \(×1.2\)/);
    expect(status).toHaveTextContent(/No newer reading yet/);
    rerender(<ReadingStrip data={air()} station={undefined} outdated air={{ refreshing: true }} />);
    expect(screen.getAllByRole("status")[0]).toHaveTextContent(/Outdated reading from/);
    expect(screen.getAllByRole("status")[0]).toHaveTextContent(/Checking for newer data/);
  });

  it("counts down to clean air and turns alerts on", async () => {
    class N {
      static permission: NotificationPermission = "default";
      static requestPermission = vi.fn(async () => "granted" as NotificationPermission);
    }
    vi.stubGlobal("Notification", N);
    render(<CountdownCard outlook={dayOutlook(air(), NOW)} />);
    const section = screen.getByRole("region", { name: "Clean-air countdown" });
    expect(section).toHaveTextContent(/clean air/i);
    await userEvent.setup().click(screen.getByRole("button", { name: "Turn on smog alerts" }));
    expect(N.requestPermission).toHaveBeenCalled();
  });
});
