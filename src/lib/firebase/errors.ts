/** Plain-language messages for the Firebase errors families actually hit. */
const MESSAGES: Record<string, string> = {
  "auth/admin-restricted-operation":
    "Anonymous sign-in is disabled. Enable it in Firebase console → Authentication → Sign-in method.",
  "auth/operation-not-allowed":
    "This sign-in method isn't enabled for the Firebase project yet (Authentication → Sign-in method).",
  "auth/popup-closed-by-user": "Sign-in was cancelled.",
  "auth/cancelled-popup-request": "Sign-in was cancelled.",
  "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups for this site and try again.",
  "auth/invalid-credential":
    "That email and password don't match. If you joined with Google, use Continue with Google, or reset your password below.",
  "auth/wrong-password":
    "That email and password don't match. If you joined with Google, use Continue with Google, or reset your password below.",
  "auth/user-not-found":
    "That email and password don't match. If you joined with Google, use Continue with Google, or reset your password below.",
  "auth/email-already-in-use": "An account with this email already exists. Sign in instead.",
  "auth/credential-already-in-use": "An account with this email already exists. Sign in instead.",
  "auth/account-exists-with-different-credential":
    "This email is already linked to another sign-in method. Sign in with your email and password instead.",
  "auth/user-disabled": "This account has been turned off. Contact support for help.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/weak-password": "Choose a stronger password (at least 8 characters).",
  "auth/too-many-requests": "Too many attempts. Wait a minute, then try again.",
  "auth/requires-recent-login": "For your security, sign in again to do that.",
  "auth/network-request-failed":
    "You appear to be offline. Your data is saved on this device and will sync later.",
  "auth/unauthorized-domain":
    "This domain is not authorised. Add it in Firebase console → Authentication → Settings → Authorized domains.",
};

/** Human-readable explanation for common Firebase sign-in and setup errors. */
export function friendlyCloudError(err: { code?: string; message?: string }): string {
  return (err.code && MESSAGES[err.code]) || err.message || "Unknown error";
}
