const sdk = vi.hoisted(() => ({
  initializeApp: vi.fn(() => ({ name: "app" })),
  getApps: vi.fn((): unknown[] => []),
  getApp: vi.fn(() => ({ name: "existing" })),
  getAuth: vi.fn(() => ({ kind: "auth" })),
  initializeFirestore: vi.fn((): unknown => ({ kind: "db" })),
  getFirestore: vi.fn(() => ({ kind: "db-existing" })),
  configured: true,
}));
vi.mock("firebase/app", () => ({
  initializeApp: sdk.initializeApp,
  getApps: sdk.getApps,
  getApp: sdk.getApp,
}));
vi.mock("firebase/auth", () => ({ getAuth: sdk.getAuth }));
vi.mock("firebase/firestore", () => ({
  initializeFirestore: sdk.initializeFirestore,
  getFirestore: sdk.getFirestore,
  persistentLocalCache: vi.fn(() => ({})),
  persistentMultipleTabManager: vi.fn(() => ({})),
}));
vi.mock("@/lib/firebase/config", () => ({
  firebaseConfig: { apiKey: "test", projectId: "test" },
  isFirebaseConfigured: () => sdk.configured,
}));

const load = async () => {
  vi.resetModules();
  return (await import("@/lib/firebase/client")).getFirebase;
};

beforeEach(() => {
  Object.values(sdk).forEach((v) => typeof v === "function" && "mockClear" in v && v.mockClear());
  sdk.configured = true;
});

describe("firebase client", () => {
  it("is off when the deployment has no Firebase config", async () => {
    sdk.configured = false;
    const getFirebase = await load();
    expect(getFirebase()).toBeNull();
    expect(sdk.initializeApp).not.toHaveBeenCalled();
  });

  it("initialises once, with an offline cache, and reuses the handles", async () => {
    const getFirebase = await load();
    const first = getFirebase();
    expect(first).toEqual({ app: { name: "app" }, auth: { kind: "auth" }, db: { kind: "db" } });
    expect(getFirebase()).toBe(first);
    expect(sdk.initializeApp).toHaveBeenCalledTimes(1);
  });

  it("reuses an existing app and Firestore after a hot reload", async () => {
    sdk.getApps.mockReturnValueOnce([{}]);
    sdk.initializeFirestore.mockImplementationOnce(() => {
      throw new Error("already initialised");
    });
    const getFirebase = await load();
    expect(getFirebase()).toEqual({
      app: { name: "existing" },
      auth: { kind: "auth" },
      db: { kind: "db-existing" },
    });
  });
});
