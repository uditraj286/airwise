/**
 * Every screen rendered the way a family sees it: inside the real app shell, talking to the real API route
 * handlers (with deterministic sample air data), so components, hooks and routes are tested together.
 */
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextRequest } from "next/server";
import { lazy, Suspense, type ComponentType } from "react";
import { profileStore, doneStore, planStore } from "@/lib/profile/store";
import { placesStore } from "@/lib/places";
import { profile } from "../fixtures";

process.env.AIRWISE_MOCK_DATA = "1";
process.env.AIR_RATE_LIMIT_PER_MIN = "100000";
delete process.env.GEMINI_API_KEY;

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  pathname: "/",
  params: new URLSearchParams(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push, replace: nav.replace, back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => nav.pathname,
  useSearchParams: () => nav.params,
}));
// next/dynamic → React.lazy, so below-the-fold cards render in tests too.
vi.mock("next/dynamic", () => ({
  default: (loader: () => Promise<ComponentType<Record<string, unknown>>>) => {
    const Lazy = lazy(async () => ({ default: await loader() }));
    return function Dynamic(props: Record<string, unknown>) {
      return (
        <Suspense fallback={null}>
          <Lazy {...props} />
        </Suspense>
      );
    };
  },
}));

const routes = {
  air: await import("@/app/api/air/route"),
  batch: await import("@/app/api/air/batch/route"),
  plan: await import("@/app/api/plan/route"),
  chat: await import("@/app/api/chat/route"),
  geocode: await import("@/app/api/geocode/route"),
  stations: await import("@/app/api/stations/route"),
};
const { AppShell } = await import("@/components/layout/AppShell");
const { Dashboard } = await import("@/components/Dashboard");
const { PlanView } = await import("@/components/plan/PlanView");
const { HealthView } = await import("@/components/HealthView");
const { HacksView } = await import("@/components/HacksView");
const { SettingsView } = await import("@/components/SettingsView");
const { ChatView } = await import("@/components/chat/ChatView");
const { OnboardingForm } = await import("@/components/OnboardingForm");
const { AuthCard } = await import("@/components/auth/AuthCard");

/** Browser fetch → the app's own route handlers. Outside services (geocoding, stations) answer with nothing. */
function installApi(): void {
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), "http://localhost");
    if (url.hostname === "geocoding-api.open-meteo.com")
      return Response.json({
        results: [
          {
            name: "Raghopur",
            latitude: 25.56,
            longitude: 84.87,
            admin3: "Bihta",
            admin2: "Patna district",
            admin1: "Bihar",
            country: "India",
          },
          { name: "Raghopur", latitude: 25.7, longitude: 85.4, admin1: "Bihar", country: "India" },
        ],
      });
    if (url.origin !== "http://localhost") return new Response("[]", { status: 200 });
    const headers = new Headers(init?.headers);
    headers.set("host", "localhost");
    const req = new NextRequest(url, { method: init?.method ?? "GET", body: init?.body ?? null, headers });
    const path = url.pathname;
    if (path === "/api/air") return routes.air.GET(req);
    if (path === "/api/air/batch") return routes.batch.GET(req);
    if (path === "/api/plan") return routes.plan.POST(req);
    if (path === "/api/chat") return routes.chat.POST(req);
    if (path === "/api/geocode") return routes.geocode.GET(req);
    if (path === "/api/stations") return routes.stations.GET(req);
    return new Response("not found", { status: 404 });
  });
}

function inApp(ui: React.ReactNode, path = "/") {
  nav.pathname = path;
  return render(<AppShell>{ui}</AppShell>);
}

beforeEach(() => {
  localStorage.clear();
  profileStore.write(profile());
  doneStore.write(null);
  planStore.write(null);
  placesStore.write([]);
  nav.push.mockClear();
  nav.replace.mockClear();
  nav.params = new URLSearchParams();
  installApi();
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => vi.unstubAllGlobals());

describe("dashboard", () => {
  it("leads with the live AQI and the best time, then loads every card", async () => {
    inApp(<Dashboard />);
    expect(
      await screen.findByText(/Lowest particle levels in daylight/i, {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Estimated AQI" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Next clean air" })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: /Your places/i })).toBeInTheDocument();
    expect(await screen.findByText("Sample station A")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: /What's in your air/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Skip to content/i })).toHaveAttribute("href", "#main");
  });

  it("opens the alerts and account menus and closes them with Escape", async () => {
    inApp(<Dashboard />);
    const user = userEvent.setup();
    await screen.findByText(/Lowest particle levels in daylight/i, {}, { timeout: 5000 });
    await user.click(screen.getByRole("button", { name: /^Alerts/ }));
    const dialog = screen.getByRole("dialog", { name: "Alerts" });
    expect(within(dialog).getByText(/Live air in/)).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Alerts" })).not.toBeInTheDocument();

    const account = screen.getByRole("button", { name: "Account: Guest" });
    await user.click(account);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("searches the hacks library from the top bar and opens the mobile menu", async () => {
    inApp(<Dashboard />);
    const user = userEvent.setup();
    await screen.findByText(/Lowest particle levels in daylight/i, {}, { timeout: 5000 });
    const search = screen.getByRole("searchbox");
    await user.type(search, "purifier{Enter}");
    expect(nav.push).toHaveBeenCalledWith("/hacks?q=purifier");
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("dialog", { name: "Menu" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
  });

  it("sends a visitor without a household to the welcome page", async () => {
    profileStore.write(null);
    inApp(<Dashboard />);
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/login"));
    expect(screen.getByRole("status", { name: /Loading your household/ })).toBeInTheDocument();
  });

  it("shows a retry message when air data is unavailable", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ error: "Air data unavailable" }, { status: 502 }));
    inApp(<Dashboard />);
    expect(await screen.findByText(/Air quality unavailable/i)).toBeInTheDocument();
  });
});

describe("daily plan", () => {
  it("builds a timed plan, ticks a step off and counts it", async () => {
    inApp(<PlanView />, "/plan");
    const user = userEvent.setup();
    expect(
      await screen.findByRole("heading", { name: /Your day, step by step/ }, { timeout: 8000 }),
    ).toBeVisible();
    expect(screen.getByText(/0 of \d+ done/)).toBeInTheDocument();
    await user.click(screen.getAllByRole("checkbox", { name: /^Mark .* as done$/ })[0]!);
    expect(screen.getByText(/1 of \d+ done/)).toBeInTheDocument();
    expect(screen.getByText(/Estimated fine particles each person breathes in/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Less smoke breathed" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Health watch/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "New plan" }));
    expect(
      await screen.findByRole("heading", { name: /Your day, step by step/ }, { timeout: 8000 }),
    ).toBeVisible();
  });

  it("explains when the plan can't be built and offers a retry", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ error: "Plan service is busy" }, { status: 503 }));
    inApp(<PlanView />, "/plan");
    expect(await screen.findByText(/Plan service is busy/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Try again|Retry/i })).toBeInTheDocument();
  });
});

describe("health & help", () => {
  it("gives activity advice for the chosen group, plus emergency numbers and the mask guide", async () => {
    inApp(<HealthView />, "/health");
    const user = userEvent.setup();
    expect(screen.getByRole("link", { name: /112/ })).toHaveAttribute("href", "tel:112");
    expect(screen.getByRole("link", { name: /Hospitals near you/ }).getAttribute("href")).toMatch(
      /maps\/search\/hospital\/@\d+\.\d{2},\d+\.\d{2},13z/,
    );
    expect(await screen.findByText("A walk outside", {}, { timeout: 5000 })).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Healthy adults" }));
    expect(screen.getByRole("radio", { name: "Healthy adults" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("heading", { name: /When to get help/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Wearing an N95 mask properly/ })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: /Plan an outing/i })).toBeInTheDocument();
  });
});

describe("indoor hacks", () => {
  it("filters by the search from the top bar and by category", async () => {
    nav.params = new URLSearchParams("q=purifier");
    inApp(<HacksView />, "/hacks");
    const user = userEvent.setup();
    const search = screen.getByRole("searchbox", { name: /Search hacks/i });
    expect(search).toHaveValue("purifier");
    await user.clear(search);
    expect(screen.getByText("18 tips")).toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Myth-busters" }));
    expect(screen.getByRole("heading", { name: /Myth: house plants clean the air/ })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Seal the gaps" })).not.toBeInTheDocument();
  });
});

describe("settings", () => {
  it("switches language, which also changes the page language", async () => {
    inApp(<SettingsView />, "/settings");
    const user = userEvent.setup();
    await user.click(screen.getByRole("radio", { name: "हिन्दी" }));
    expect(profileStore.read()?.language).toBe("hi");
    await waitFor(() => expect(document.documentElement.lang).toBe("hi"));
  });
});

describe("ask AirWise", () => {
  it("streams a plain-text answer grounded in the household and live air", async () => {
    inApp(<ChatView />, "/ask");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /Can the kids play outside\?/ }));
    const log = await screen.findByRole("log", { name: "Conversation" });
    expect(log).toHaveAttribute("aria-live", "polite");
    expect(within(log).getByText(/Can the kids play outside\?/)).toBeInTheDocument();
    await waitFor(() => expect(log).toHaveAttribute("aria-busy", "false"), { timeout: 8000 });
    const answer = within(log).getAllByRole("listitem").at(-1)!;
    expect(answer.textContent?.length).toBeGreaterThan(40);
    expect(answer.textContent).not.toMatch(/\*\*|`|^#/);
    await user.click(screen.getByRole("button", { name: /New chat/i }));
    expect(screen.queryByRole("log")).not.toBeInTheDocument();
  });
});

describe("first-run setup", () => {
  it("walks a new guest through all four steps and saves the household", async () => {
    profileStore.write(null);
    nav.pathname = "/setup";
    render(<OnboardingForm mode="setup" fresh />);
    const user = userEvent.setup();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    // Moving to a step focuses it on the next frame (for screen readers); wait for that before typing.
    const next = () => screen.getByRole("button", { name: /^(Next|Continue)/ });
    const settled = () => new Promise((r) => setTimeout(r, 40));
    await user.click(next());
    expect(await screen.findByRole("alert")).toBeInTheDocument(); // no place chosen yet
    await user.click(screen.getByRole("combobox"));
    await user.click((await screen.findAllByRole("option", { name: /Delhi/ }))[0]!);
    await user.click(next());
    await settled();
    expect(document.activeElement?.textContent).toMatch(/Who lives with you/);
    const name = screen.getAllByRole("textbox")[0]!;
    await user.clear(name);
    await user.type(name, "Priya");
    await user.click(screen.getByRole("button", { name: "Add family member" }));
    const names = screen.getAllByRole("textbox");
    await user.type(names.at(-1)!, "Dadi");
    await user.selectOptions(screen.getAllByRole("combobox").at(-1)!, "senior");
    await user.click(screen.getAllByRole("checkbox", { name: "Heart condition" }).at(-1)!);
    await user.click(screen.getByRole("button", { name: "Add family member" }));
    await user.click(screen.getAllByRole("button", { name: /^Remove/ }).at(-1)!);
    await user.click(next());
    await user.click(next());
    await user.click(screen.getByRole("button", { name: "Back" }));
    await user.click(next());
    await user.click(screen.getByRole("button", { name: "Go to my dashboard" }));
    await waitFor(() => expect(profileStore.read()?.members.map((m) => m.name)).toEqual(["Priya", "Dadi"]));
    expect(profileStore.read()?.members[1]?.conditions).toContain("heart");
    expect(nav.push).toHaveBeenCalled();
  });
});

describe("sign-in page", () => {
  it("validates the form inline, switches mode and offers guest access", async () => {
    nav.pathname = "/login";
    render(<AuthCard />);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    await user.click(screen.getByRole("radio", { name: "Create account" }));
    expect(screen.getByLabelText("Your name")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(screen.getByLabelText("Password", { exact: true })).toHaveAttribute("type", "text");
    await user.click(screen.getByRole("button", { name: "Continue as a guest" }));
    expect(nav.push).toHaveBeenCalledWith("/setup?new=1");
    await user.click(screen.getByRole("button", { name: /sample family/ }));
    expect(profileStore.read()?.sample).toBe(true);
    expect(screen.getByRole("status")).toHaveTextContent(/Accounts are switched off/);
  });
});

describe("interactions across the app", () => {
  it("chat: stop, retry, copy, error and a fresh start", async () => {
    inApp(<ChatView />, "/ask");
    const user = userEvent.setup();
    const copy = vi.spyOn(navigator.clipboard, "writeText");
    const box = screen.getByRole("textbox");
    await user.type(box, "When should Dadi walk?{Enter}");
    const log = await screen.findByRole("log", { name: "Conversation" });
    await waitFor(() => expect(log).toHaveAttribute("aria-busy", "false"), { timeout: 8000 });
    await user.click(screen.getByRole("button", { name: "Copy answer" }));
    expect(copy).toHaveBeenCalled();
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Retry this answer" }));
    await waitFor(() => expect(log).toHaveAttribute("aria-busy", "false"), { timeout: 8000 });

    vi.stubGlobal("fetch", async () =>
      Response.json({ error: "Too many requests, please slow down." }, { status: 429 }),
    );
    await user.type(screen.getByRole("textbox"), "Is a purifier worth it?{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(/slow down/);
  });

  it("location search: type-ahead results nearest first, arrow keys and Enter", async () => {
    inApp(<SettingsView />, "/settings");
    const user = userEvent.setup();
    const box = screen.getByRole("combobox");
    await user.type(box, "Ragho");
    const first = await screen.findAllByRole("option", { name: /Raghopur/ }, { timeout: 4000 });
    expect(first[0]).toHaveTextContent(/Bihta/);
    await user.keyboard("{ArrowDown}{ArrowUp}{ArrowDown}{Enter}");
    await waitFor(() => expect(profileStore.read()?.location.name).toMatch(/Raghopur/));
    await user.type(box, "x");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("setup: home and travel answers are saved", async () => {
    nav.pathname = "/onboarding";
    render(<OnboardingForm mode="edit" />);
    const user = userEvent.setup();
    for (const tab of screen
      .getAllByRole("button")
      .filter((b) => /Your home|Getting around/.test(b.textContent ?? ""))) {
      await user.click(tab);
      for (const select of screen.queryAllByRole("combobox")) {
        const options = within(select).queryAllByRole("option");
        if (options.length > 1) await user.selectOptions(select, options.at(-1)!);
      }
      for (const box of screen.queryAllByRole("checkbox")) await user.click(box);
      for (const num of screen.queryAllByRole("spinbutton") as HTMLInputElement[]) {
        const value = String(Number(num.min || 0) + 1); // the smallest sensible answer
        await user.clear(num);
        await user.type(num, value);
      }
    }
    await user.click(screen.getByRole("button", { name: /Save (changes|household)/ }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/"));
  });

  it("charts, places, theme and menu respond to clicks", async () => {
    profileStore.write(profile());
    planStore.write(null);
    inApp(<Dashboard />);
    const user = userEvent.setup();
    await screen.findByText(/Lowest particle levels in daylight/i, {}, { timeout: 5000 });
    // PM2.5 chart ranges
    for (const range of ["Past 12h", "Next days", "Next 12h"])
      await user.click(screen.getByRole("radio", { name: range }));
    await user.click(screen.getByRole("radio", { name: "Usual sources" }));
    // day timeline hour detail
    const hours = screen.getAllByRole("button", { name: /micrograms per cubic metre\. / });
    await user.click(hours[3]!);
    // week bars
    await user.click(screen.getByRole("button", { name: /^Today: / }));
    // places: add one through the picker, switch to it, then remove it
    await user.click(screen.getByRole("button", { name: "Add place" }));
    const picker = screen.getAllByRole("combobox").at(-1)!;
    await user.type(picker, "Ragho");
    await user.click((await screen.findAllByRole("option", { name: /Raghopur/ }, { timeout: 4000 }))[0]!);
    expect(await screen.findByRole("button", { name: /Remove Raghopur/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Remove Raghopur/ }));
    // theme
    await user.click(screen.getByRole("button", { name: "Dark theme" }));
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    await user.click(screen.getByRole("button", { name: "Light theme" }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    // refresh and the mobile drawer
    await user.click(screen.getByRole("button", { name: "Update data" }));
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const drawer = screen.getByRole("dialog", { name: "Menu" });
    await user.click(within(drawer).getAllByRole("button", { name: "Close menu" }).at(-1)!);
    expect(screen.queryByRole("dialog", { name: "Menu" })).not.toBeInTheDocument();
  });

  it("dashboard reflects a built plan and finished steps", async () => {
    inApp(<PlanView />, "/plan");
    const user = userEvent.setup();
    await screen.findByRole("heading", { name: /Your day, step by step/ }, { timeout: 8000 });
    for (const box of screen.getAllByRole("checkbox", { name: /^Mark .* as done$/ }).slice(0, 2))
      await user.click(box);
    const { unmount } = { unmount: () => undefined };
    unmount();
    document.body.innerHTML = "";
    inApp(<Dashboard />);
    await screen.findByText(/Lowest particle levels in daylight/i, {}, { timeout: 5000 });
    expect(screen.getByRole("heading", { name: "Next step" })).toBeInTheDocument();
    expect(screen.getAllByText(/Done \(2\)/).length).toBeGreaterThan(0);
  });
});
