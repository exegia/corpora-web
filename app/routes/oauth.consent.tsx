import { Auth } from "@/components/auth"
import { Skeleton } from "@/components/ui/skeleton"
import {
    AuthError,
    decideConsent,
    getConsentRequest,
    requireSession,
    type ConsentDecision,
    type ConsentLookup,
    type ConsentRequest,
} from "@/lib/auth"
import { useLoadingSound, useReadySound } from "@/lib/sounds"
import { AuthCard, Button } from "@exegia/corpora-ui"
import { Suspense, useEffect, useRef, useState } from "react"
import { Await } from "react-router"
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
    const user = await requireSession(request)

    const authorizationId = new URL(request.url).searchParams.get("authorization_id")
    return { lookup: loadConsent(authorizationId, user.id) }
}

type ConsentResult = ConsentLookup | { kind: "error"; message: string }

async function loadConsent(id: string | null, userId: string): Promise<ConsentResult> {
    if (!id) return { kind: "error", message: "This link is missing its authorization request." }
    try {
        return await getConsentRequest(id, userId)
    } catch (cause) {
        return {
            kind: "error",
            message:
                cause instanceof AuthError ? cause.message : "Something went wrong loading this authorization request.",
        }
    }
}

function ConsentSkeleton() {
    useLoadingSound()
    return (
        <div
            role="status"
            aria-busy="true"
            aria-label="Loading authorization request"
            className="flex w-full max-w-sm flex-col gap-4">
            <Skeleton className="mx-auto size-10 rounded-lg" />
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-12 w-full" />
            <div className="flex gap-2">
                <Skeleton className="h-10 flex-1" />
                <Skeleton className="h-10 flex-1" />
            </div>
        </div>
    )
}

const SCOPE_LABELS: Record<string, string> = {
    openid: "Confirm who you are",
    email: "See your email address",
    profile: "See your name and profile picture",
    phone: "See your phone number",
    offline_access: "Stay connected until you revoke access",
}

export default function OAuthConsent({ loaderData }: Route.ComponentProps) {
    return (
        <Suspense fallback={<ConsentSkeleton />}>
            <Await resolve={loaderData.lookup}>
                {(result: ConsentResult) => <ConsentResultView result={result} />}
            </Await>
        </Suspense>
    )
}

function ConsentResultView({ result }: { result: ConsentResult }) {
    useReadySound()
    const redirected = useRef<string | null>(null)
    useEffect(() => {
        if (result.kind === "redirect" && redirected.current !== result.url) {
            redirected.current = result.url
            window.location.assign(result.url)
        }
    }, [result])
    if (result.kind === "redirect") return <p role="status">Returning to the app…</p>
    if (result.kind === "error") {
        return (
            <AuthCard
                logo={<Auth.Logo />}
                accent={Auth.ACCENT}
                title="We couldn't open this request"
                description={result.message}>
                <p className="text-sm text-muted-foreground">
                    Start the connection again from the app that sent you here.
                </p>
            </AuthCard>
        )
    }
    return <ConsentForm key={result.request.authorizationId} request={result.request} />
}

function ConsentForm({ request }: { request: ConsentRequest }) {
    const [pending, setPending] = useState<ConsentDecision | null>(null)
    const [error, setError] = useState<string | null>(null)

    async function decide(decision: ConsentDecision) {
        setPending(decision)
        setError(null)
        try {
            // The client's callback is another origin or a local development
            // server, so this is a document navigation, not a route change.
            window.location.assign(await decideConsent(request, decision))
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Something went wrong.")
            setPending(null)
        }
    }
  }

    return (
        <AuthCard
            logo={<Auth.Logo />}
            accent={Auth.ACCENT}
            title={`Connect ${request.client.name}?`}
            description={
                <>
                    It can act as <strong className="font-medium">{request.userEmail}</strong>. Your account permissions
                    may give it access to data beyond the profile details listed here.
                </>
            }>
            <div className="flex flex-col gap-4 select-text">
                {request.scopes.length > 0 && (
                    <ul className="list-disc space-y-1 pl-5 text-sm">
                        {request.scopes.map(scope => (
                            <li key={scope}>{Object.hasOwn(SCOPE_LABELS, scope) ? SCOPE_LABELS[scope] : scope}</li>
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
