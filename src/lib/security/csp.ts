/**
 * Content-Security-Policy for every page. Scripts run only with the per-request nonce
 * (`'strict-dynamic'` lets those trusted scripts load Firebase's Google sign-in helper),
 * so there is no `'unsafe-inline'` for scripts. Only the Firebase origins sign-in and sync need are allowed.
 */
export const FIREBASE_CONNECT = [
  "https://firestore.googleapis.com",
  "https://identitytoolkit.googleapis.com",
  "https://securetoken.googleapis.com",
  "https://firebaseinstallations.googleapis.com",
  "https://*.firebaseapp.com",
] as const;

/** A fresh, unguessable nonce (base64 of a random UUID). */
export const makeNonce = (): string => btoa(crypto.randomUUID());

export function buildCsp(nonce: string, isDev = false): string {
  return [
    "default-src 'self'",
    // https: is a fallback for old browsers only; browsers that support 'strict-dynamic' ignore it.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://apis.google.com${isDev ? " 'unsafe-eval'" : ""}`,
    // Inline styles come from React style props and next/font; styles cannot run code.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://lh3.googleusercontent.com",
    "font-src 'self' data:",
    `connect-src 'self' ${FIREBASE_CONNECT.join(" ")}`,
    "frame-src https://*.firebaseapp.com https://accounts.google.com",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
}

/** API responses are JSON or text and never render: deny everything. */
export const API_CSP = "default-src 'none'; frame-ancestors 'none'";
