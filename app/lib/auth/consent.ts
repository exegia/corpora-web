import { getSupabase } from "@/lib/supabase";
import { getCurrentUser } from "./session";
import { AuthError } from "./types";

// OAuth 2.1 *server* side: this app is where a third-party client (an MCP
// client, an AI agent) sends the user to approve access to their account.
// Distinct from `./oauth`, which is this app signing in *with* a provider.

/** What the consent screen shows before the user decides. */
export interface ConsentRequest {
    authorizationId: string
    client: { id: string; name: string; uri: string | null }
    /** Where the client will be sent afterwards; shown so a spoofed name is checkable. */
    redirectUri: string
    scopes: string[]
    /** The account that would be shared — the one signed in on this browser. */
    userId: string
    userEmail: string
}

/**
 * Either a request that still needs a decision, or — when the user already
 * approved this client for these scopes — the URL to send them straight on to.
 */
export type ConsentLookup = { kind: "pending"; request: ConsentRequest } | { kind: "redirect"; url: string }

export type ConsentDecision = "approve" | "deny"

function fail(action: string, message: string | undefined): never {
    throw new AuthError(`Could not ${action}: ${message ?? "unexpected error"}`)
}

// Supabase supplies the registered callback. Only navigate to web URLs or
// loopback development servers, never arbitrary executable URI schemes.
function callbackURL(value: string): string {
    const url = URL.parse(value)
    if (
        url &&
        !url.username &&
        !url.password &&
        (url.protocol === "https:" ||
            (url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
    ) {
        return url.href
    }
    throw new AuthError("This app has an unsupported callback URL.")
}

function validateId(id: string) {
    if (!/^[A-Za-z0-9_-]+$/.test(id)) throw new AuthError("Invalid authorization request.")
}

export async function getConsentRequest(authorizationId: string, userId: string): Promise<ConsentLookup> {
    validateId(authorizationId)
    const { data, error } = await getSupabase().auth.oauth.getAuthorizationDetails(authorizationId)
    if (error || !data) fail("load this authorization request", error?.message)

    if (!("authorization_id" in data)) return { kind: "redirect", url: callbackURL(data.redirect_url) }
    if (data.authorization_id !== authorizationId || data.user.id !== userId) {
        throw new AuthError("This request does not match the signed-in account.")
    }

    return {
        kind: "pending",
        request: {
            authorizationId: data.authorization_id,
            client: { id: data.client.id, name: data.client.name, uri: data.client.uri || null },
            redirectUri: callbackURL(data.redirect_uri),
            scopes: data.scope.split(" ").filter(Boolean),
            userId: data.user.id,
            userEmail: data.user.email,
        },
    }
}

/** Records the decision and returns the URL that hands the user back to the client. */
export async function decideConsent(request: ConsentRequest, decision: ConsentDecision): Promise<string> {
    const { authorizationId, userId } = request
    validateId(authorizationId)
    if ((await getCurrentUser())?.id !== userId) {
        throw new AuthError("The signed-in account changed. Reload this request to continue.")
    }
    const oauth = getSupabase().auth.oauth
    const { data, error } =
        decision === "approve"
            ? await oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
            : await oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true })
    if (error || !data) fail(`${decision} this request`, error?.message)
    return callbackURL(data.redirect_url)
}
