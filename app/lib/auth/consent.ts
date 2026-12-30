import { getSupabase } from "@/lib/supabase"
import { AuthError } from "./types"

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

export async function getConsentRequest(authorizationId: string): Promise<ConsentLookup> {
    const { data, error } = await getSupabase().auth.oauth.getAuthorizationDetails(authorizationId)
    if (error || !data) fail("load this authorization request", error?.message)

    if (!("authorization_id" in data)) return { kind: "redirect", url: data.redirect_url }

    return {
        kind: "pending",
        request: {
            authorizationId: data.authorization_id,
            client: { id: data.client.id, name: data.client.name, uri: data.client.uri || null },
            redirectUri: data.redirect_uri,
            scopes: data.scope.split(" ").filter(Boolean),
            userEmail: data.user.email,
        },
    }
}

/** Records the decision and returns the URL that hands the user back to the client. */
export async function decideConsent(authorizationId: string, decision: ConsentDecision): Promise<string> {
    const oauth = getSupabase().auth.oauth
    const { data, error } =
        decision === "approve"
            ? await oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
            : await oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true })
    if (error || !data) fail(`${decision} this request`, error?.message)
    return data.redirect_url
}
