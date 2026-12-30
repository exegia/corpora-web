import OAuthConsentRoute, { clientLoader as consentLoader } from "@/routes/oauth.consent";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRoutesStub } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mocked at the Supabase boundary, like auth.test.tsx: the real guard and the
// real `lib/auth` mapping run, only the network is faked.
const { authApi } = vi.hoisted(() => ({
    authApi: {
        getSession: vi.fn(),
        oauth: {
            getAuthorizationDetails: vi.fn(),
            approveAuthorization: vi.fn(),
            denyAuthorization: vi.fn(),
        },
    },
  },
}))

vi.mock("@/lib/supabase", () => ({ getSupabase: () => ({ auth: authApi }) }))

const DETAILS = {
    authorization_id: "auth-1",
    redirect_uri: "http://localhost:6274/oauth/callback",
    client: { id: "c-1", name: "Claude Code", uri: "", logo_uri: "" },
    user: { id: "u-1", email: "qa@exegia.co" },
    scope: "openid email",
}

const assign = vi.fn()

function renderAt(path: string) {
    const Stub = createRoutesStub([
        {
            path: "/oauth/consent",
            Component: OAuthConsentRoute as never,
            loader: consentLoader as never,
            HydrateFallback: () => null,
        },
        { path: "/login", Component: () => <p>login screen</p> },
    ])
    render(<Stub initialEntries={[path]} />)
}

beforeEach(() => {
    vi.clearAllMocks()
    vi.stubGlobal("location", { ...window.location, assign })
    authApi.getSession.mockResolvedValue({
        data: { session: { user: { id: "u-1", email: "qa@exegia.co" } } },
        error: null,
    })
    authApi.oauth.getAuthorizationDetails.mockResolvedValue({ data: DETAILS, error: null })
})

afterEach(() => vi.unstubAllGlobals())

describe("/oauth/consent", () => {
    it("sends a signed-out visitor to login", async () => {
        authApi.getSession.mockResolvedValue({ data: { session: null }, error: null })
        renderAt("/oauth/consent?authorization_id=auth-1")

        expect(await screen.findByText("login screen")).toBeInTheDocument()
        expect(authApi.oauth.getAuthorizationDetails).not.toHaveBeenCalled()
    })
    authApi.oauth.getAuthorizationDetails.mockReturnValueOnce(pending)
    renderAt("/oauth/consent?authorization_id=auth-1")
    expect(await screen.findByRole("status", { name: "Loading authorization request" })).toBeInTheDocument()
    finish()
    expect(await screen.findByRole("button", { name: "Approve" })).toBeInTheDocument()
  })

    it("shows the consent skeleton while the details load", async () => {
        let finish!: () => void
        const pending = new Promise(resolve => {
            finish = () => resolve({ data: DETAILS, error: null })
        })
        authApi.oauth.getAuthorizationDetails.mockReturnValueOnce(pending)
        renderAt("/oauth/consent?authorization_id=auth-1")
        expect(await screen.findByRole("status", { name: "Loading authorization request" })).toBeInTheDocument()
        finish()
        expect(await screen.findByRole("button", { name: "Approve" })).toBeInTheDocument()
    })

    it("shows who is asking, as whom, for what, and where it returns", async () => {
        renderAt("/oauth/consent?authorization_id=auth-1")

        expect(await screen.findByText("Connect Claude Code?")).toBeInTheDocument()
        expect(screen.getByText("qa@exegia.co")).toBeInTheDocument()
        expect(screen.getByText("See your email address")).toBeInTheDocument()
        expect(screen.getByText("http://localhost:6274/oauth/callback")).toBeInTheDocument()
        expect(authApi.oauth.getAuthorizationDetails).toHaveBeenCalledWith("auth-1")
    })
    renderAt("/oauth/consent?authorization_id=auth-1")

    it("approves and hands the browser back to the client", async () => {
        authApi.oauth.approveAuthorization.mockResolvedValue({
            data: { redirect_url: "http://localhost:6274/oauth/callback?code=abc" },
            error: null,
        })
        renderAt("/oauth/consent?authorization_id=auth-1")

    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith("http://localhost:6274/oauth/callback?code=abc"),
    )
    expect(authApi.oauth.approveAuthorization).toHaveBeenCalledWith("auth-1", {
      skipBrowserRedirect: true,
    })
    expect(authApi.oauth.denyAuthorization).not.toHaveBeenCalled()
  })

        await waitFor(() => expect(assign).toHaveBeenCalledWith("http://localhost:6274/oauth/callback?code=abc"))
        expect(authApi.oauth.approveAuthorization).toHaveBeenCalledWith("auth-1", {
            skipBrowserRedirect: true,
        })
        expect(authApi.oauth.denyAuthorization).not.toHaveBeenCalled()
    })
    renderAt("/oauth/consent?authorization_id=auth-1")

    it("denies without approving", async () => {
        authApi.oauth.denyAuthorization.mockResolvedValue({
            data: { redirect_url: "http://localhost:6274/oauth/callback?error=access_denied" },
            error: null,
        })
        renderAt("/oauth/consent?authorization_id=auth-1")

        await userEvent.click(await screen.findByRole("button", { name: "Deny" }))

        await waitFor(() => expect(assign).toHaveBeenCalledTimes(1))
        expect(assign.mock.calls[0][0]).toContain("error=access_denied")
        expect(authApi.oauth.approveAuthorization).not.toHaveBeenCalled()
    })
    renderAt("/oauth/consent?authorization_id=auth-1")

    it("explains a request that cannot be loaded instead of offering Approve", async () => {
        authApi.oauth.getAuthorizationDetails.mockResolvedValue({
            data: null,
            error: { message: "authorization request expired" },
        })
        renderAt("/oauth/consent?authorization_id=auth-1")

        expect(await screen.findByText(/authorization request expired/)).toBeInTheDocument()
        expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument()
    })

    it("rejects a link with no authorization_id", async () => {
        renderAt("/oauth/consent")

        expect(await screen.findByText(/missing its authorization request/)).toBeInTheDocument()
        expect(authApi.oauth.getAuthorizationDetails).not.toHaveBeenCalled()
    })

    it("rejects a malformed authorization ID before calling the SDK", async () => {
        renderAt("/oauth/consent?authorization_id=bad%2Fid")
        expect(await screen.findByText(/Invalid authorization request/)).toBeInTheDocument()
        expect(authApi.oauth.getAuthorizationDetails).not.toHaveBeenCalled()
    })

    it("requires the same signed-in account when deciding", async () => {
        renderAt("/oauth/consent?authorization_id=auth-1")
        const button = await screen.findByRole("button", { name: "Approve" })
        authApi.getSession.mockResolvedValue({
            data: { session: { user: { id: "u-2", email: "other@example.com" } } },
            error: null,
        })
        await userEvent.click(button)
        expect(await screen.findByRole("alert")).toHaveTextContent("account changed")
        expect(authApi.oauth.approveAuthorization).not.toHaveBeenCalled()
    })

    it("hands a preapproved request directly to the registered callback", async () => {
        const callback = "https://client.example.com/auth?code=abc"
        authApi.oauth.getAuthorizationDetails.mockResolvedValue({
            data: { redirect_url: callback },
            error: null,
        })
        renderAt("/oauth/consent?authorization_id=auth-1")
        await waitFor(() => expect(assign).toHaveBeenCalledWith(callback))
        expect(authApi.oauth.approveAuthorization).not.toHaveBeenCalled()
    })

    it("refuses a non-web preapproved callback", async () => {
        authApi.oauth.getAuthorizationDetails.mockResolvedValue({
            data: { redirect_url: "data:text/plain,invalid" },
            error: null,
        })
        renderAt("/oauth/consent?authorization_id=auth-1")
        expect(await screen.findByText(/unsupported callback/)).toBeInTheDocument()
        expect(assign).not.toHaveBeenCalled()
    })
})
