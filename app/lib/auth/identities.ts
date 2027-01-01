import {
    isAuthError as isBindingAuthError,
    getIdentities as webGetIdentities,
    linkIdentity as webLinkIdentity,
    unlinkIdentity as webUnlinkIdentity,
} from "@exegia/corpora-auth/web";
import { resolveMessage } from "@exegia/use-auth";
import { getSupabase } from "@/lib/supabase";
import {
    callbackUrl,
    consumeOAuthNext,
    ensureAuthBindings,
    stashOAuthNext,
} from "./oauth";
import { AuthError, type AuthProvider, type Identity } from "./types";

/** Where a link round-trip drops the user back: the page that offers it. */
const LINK_RETURN_PATH = "/profile"

/**
 * The bindings reject with a structured error whose `kind` maps to a
 * user-facing message; anything else gets this module's fallback phrasing.
 */
function toThrowableAuthError(cause: unknown, fallback: string): AuthError {
  if (isBindingAuthError(cause)) return new AuthError(resolveMessage(cause))
  if (cause instanceof Error && cause.message) return new AuthError(cause.message)
  return new AuthError(fallback)
}

/**
 * The sign-in identities attached to the current account — the email/password
 * one included, which is how callers can tell "last social identity" apart
 * from "last way into the account".
 */
export async function listIdentities(): Promise<Identity[]> {
  ensureAuthBindings()
  try {
    return await webGetIdentities()
  } catch (cause) {
    throw toThrowableAuthError(cause, "Unable to load your connected accounts.")
  }
}

/**
 * Attaches a provider identity to the *current* account. Same navigation
 * caveat as `signInWithProvider`: on success the whole document leaves for the
 * provider and this promise never settles here — the round-trip lands on
 * `/auth/callback`, which forwards to `/profile`. It rejects only when the
 * redirect could not start (provider disabled, manual linking off, …).
 *
 * Requires "manual linking" to be enabled on the Supabase project
 * (Authentication → Providers → Allow manual linking).
 */
export async function linkProvider(provider: AuthProvider): Promise<void> {
  ensureAuthBindings()
  // Same insurance as signInWithProvider: if the allow-list rejects
  // `redirectTo`, GoTrue falls back to the Site URL and the `?next=` is lost.
  stashOAuthNext(LINK_RETURN_PATH)
  try {
    await webLinkIdentity({
      provider,
      redirectTo: callbackUrl(LINK_RETURN_PATH),
    })
  } catch (cause) {
    consumeOAuthNext()
    throw toThrowableAuthError(cause, "Unable to connect that account.")
  }
}

/**
 * Disconnects one identity by its row key and resolves with the refreshed
 * list. GoTrue itself refuses to remove the account's only identity; the UI
 * guards that case up front, and this surfaces the server's message if a stale
 * view lets one through.
 */
export async function unlinkProvider(identityId: string): Promise<Identity[]> {
  ensureAuthBindings()
  try {
    return await webUnlinkIdentity({ identityId })
  } catch (cause) {
    throw toThrowableAuthError(cause, "Unable to disconnect that account.")
  }
}

/** What the database raises, in words fit to show. */
const CLOSE_ACCOUNT_ERRORS: Record<string, string> = {
  ACCOUNT_IS_SUPERADMIN:
    "An administrator account can't be deleted from here. Remove its administrator role first.",
  AUTH_SESSION_INVALID: "Your session has expired. Sign in again, then delete your account.",
}

/**
 * Closes the signed-in user's own account.
 *
 * `corpora_close_account` (corpora-data) takes no argument: it acts on whoever
 * the access token belongs to. It ends every session, blocks sign-in and
 * records the deletion, which is completed within 30 days. So nothing is
 * erased yet when this resolves, and the UI copy must not claim it is.
 */
export async function deleteAccount(): Promise<void> {
  const { error } = await getSupabase().rpc("corpora_close_account")
  if (error) {
    const known = Object.keys(CLOSE_ACCOUNT_ERRORS).find((code) => error.message?.includes(code))
    throw new AuthError(
      known
        ? CLOSE_ACCOUNT_ERRORS[known]
        : "Your account could not be deleted. Nothing was changed. Try again, or contact support.",
    )
  }
  // The server-side session is already gone; this only clears the browser's
  // copy. The account is closed either way, so a failure here is not an error.
  await getSupabase().auth.signOut({ scope: "local" }).catch(() => undefined)
}
