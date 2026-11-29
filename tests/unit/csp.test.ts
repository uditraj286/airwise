import { NextRequest } from "next/server";
import { API_CSP, buildCsp, makeNonce } from "@/lib/security/csp";
import { config, proxy } from "@/proxy";

const directive = (csp: string, name: string): string =>
  csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

describe("content security policy", () => {
  it("only runs scripts that carry this request's nonce", () => {
    const csp = buildCsp("abc123");
    const scripts = directive(csp, "script-src");
    expect(scripts).toContain("'nonce-abc123'");
    expect(scripts).toContain("'strict-dynamic'");
    expect(scripts).not.toContain("'unsafe-inline'");
    expect(scripts).not.toContain("'unsafe-eval'");
    expect(buildCsp("x", true)).toContain("'unsafe-eval'"); // React dev tools only, never in production
  });

  it("blocks framing, plugins, base-tag hijacks and off-site form posts", () => {
    const csp = buildCsp("n");
    for (const rule of [
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "upgrade-insecure-requests",
    ])
      expect(csp).toContain(rule);
    expect(directive(csp, "connect-src")).not.toMatch(/\*(?!\.firebaseapp\.com)/);
    expect(API_CSP).toBe("default-src 'none'; frame-ancestors 'none'");
  });

  it("makes a new, unguessable nonce every time", () => {
    const nonces = new Set(Array.from({ length: 50 }, makeNonce));
    expect(nonces.size).toBe(50);
    for (const n of nonces) expect(n).toMatch(/^[A-Za-z0-9+/=]{40,}$/);
  });

  it("puts a fresh nonce on every page response and hands it to the renderer", () => {
    const a = proxy(new NextRequest("http://localhost/plan"));
    const b = proxy(new NextRequest("http://localhost/plan"));
    const csp = a.headers.get("content-security-policy")!;
    const nonce = /'nonce-([^']+)'/.exec(csp)![1];
    expect(nonce).toBeTruthy();
    expect(b.headers.get("content-security-policy")).not.toBe(csp);
    // NextResponse.next forwards the overridden request headers to the page render.
    expect(a.headers.get("x-middleware-request-x-nonce")).toBe(nonce);
  });

  it("skips API routes, build assets and prefetches", () => {
    const { source, missing } = config.matcher[0]!;
    const re = new RegExp(`^${source}$`);
    expect(re.test("/plan")).toBe(true);
    expect(re.test("/api/air")).toBe(false);
    expect(re.test("/_next/static/chunks/a.js")).toBe(false);
    expect(missing.map((m) => m.key)).toContain("next-router-prefetch");
  });
});
