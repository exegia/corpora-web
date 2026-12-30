import { Auth } from "@/components/auth"
import {
    AuthError,
    decideConsent,
    getConsentRequest,
    requireSession,
    type ConsentDecision,
    type ConsentRequest,
} from "@/lib/auth"
import { AuthCard, Button } from "@exegia/corpora-ui"
import { useState } from "react"
import { redirect } from "react-router"
import type { Route } from "./+types/oauth.consent"

/**
 * Where Supabase Auth's OAuth 2.1 server sends a user to approve a third-party
 * client — an MCP client or AI agent asking to act as them. The path is the
 * project's Authorization Path joined to its Site URL, so it must stay
 * `/oauth/consent` unless both are changed together.
 *
 * Guarded: consent is granted *by* an account, so a signed-out visitor goes to
 * `/login` first and `requireSession` carries this URL (with its
 * `authorization_id`) back as `redirectTo`.
 */
export async function clientLoader({ request }: Route.ClientLoaderArgs) {
    await requireSession(request)

    const authorizationId = new URL(request.url).searchParams.get("authorization_id")
    if (!authorizationId) {
        return { request: null, error: "This link is missing its authorization request." }
    }

    try {
        const lookup = await getConsentRequest(authorizationId)
        // Already approved for these scopes: nothing to ask, hand straight back.
        if (lookup.kind === "redirect") throw redirect(lookup.url)
        return { request: lookup.request, error: null }
    } catch (cause) {
        if (cause instanceof Response) throw cause
        return {
            request: null,
            error:
                cause instanceof AuthError ? cause.message : "Something went wrong loading this authorization request.",
        }
    }
}

const SCOPE_LABELS: Record<string, string> = {
    openid: "Confirm who you are",
    email: "See your email address",
    profile: "See your name and profile picture",
    phone: "See your phone number",
    offline_access: "Stay connected until you revoke access",
}

export default function OAuthConsent({ loaderData }: Route.ComponentProps) {
    if (!loaderData.request) {
        return (
            <AuthCard
                logo={<Auth.Logo />}
                accent={Auth.ACCENT}
                title="We couldn't open this request"
                description={loaderData.error}>
                <p className="text-sm text-muted-foreground">
                    Start the connection again from the app that sent you here.
                </p>
            </AuthCard>
        )
    }
    return <ConsentForm request={loaderData.request} />
}

function ConsentForm({ request }: { request: ConsentRequest }) {
    const [pending, setPending] = useState<ConsentDecision | null>(null)
    const [error, setError] = useState<string | null>(null)

    async function decide(decision: ConsentDecision) {
        setPending(decision)
        setError(null)
        try {
            // The client's callback is another origin (or a localhost port, or a
            // custom scheme), so this is a document navigation, not a route change.
            window.location.assign(await decideConsent(request.authorizationId, decision))
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong.")
            setPending(null)
        }
    }

    return (
        <AuthCard
            logo={<Auth.Logo />}
            accent={Auth.ACCENT}
            title={`Connect ${request.client.name}?`}
            description={
                <>
                    It will act as <strong className="font-medium">{request.userEmail}</strong> and can do anything that
                    account can.
                </>
            }>
            <div className="flex flex-col gap-4 select-text">
                {request.scopes.length > 0 && (
                    <ul className="list-disc space-y-1 pl-5 text-sm">
                        {request.scopes.map(scope => (
                            <li key={scope}>{SCOPE_LABELS[scope] ?? scope}</li>
                        ))}
                    </ul>
                )}

                <dl className="text-xs text-muted-foreground">
                    <dt className="font-medium">You will be sent back to</dt>
                    <dd className="break-all">{request.redirectUri}</dd>
                </dl>

                {error && (
                    <p role="alert" className="text-sm text-destructive">
                        {error}
                    </p>
                )}

                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        className="flex-1"
                        disabled={pending !== null}
                        loading={pending === "deny"}
                        onClick={() => decide("deny")}>
                        Deny
                    </Button>
                    <Button
                        className="flex-1"
                        disabled={pending !== null}
                        loading={pending === "approve"}
                        onClick={() => decide("approve")}>
                        Approve
                    </Button>
                </div>
            </div>
        </AuthCard>
    )
}
