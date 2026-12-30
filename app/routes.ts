import { type RouteConfig, index, layout, route } from "@react-router/dev/routes"

export default [
    // `/` only dispatches: signed in → /dashboard, otherwise → /login.
    index("routes/index.tsx"),

    // Auth screens: their own chrome, no sidebar. `/login`, `/signup` and
    // `/forgot-password` are guest-only (each guards itself with `requireAnon`);
    // `/reset-password` and `/verify` are mid-flow and stay open.
    layout("routes/auth-layout.tsx", [
        route("login", "routes/login.tsx"),
        route("signup", "routes/signup.tsx"),
        route("forgot-password", "routes/forgot-password.tsx"),
        route("reset-password", "routes/reset-password.tsx"),
        route("verify", "routes/verify.tsx"),
        // Where OAuth providers and emailed links land.
        route("auth/callback", "routes/auth.callback.tsx"),
        // Supabase Auth's OAuth 2.1 server sends users here to approve an MCP
        // client / AI agent. Shares the auth chrome but guards itself with
        // `requireSession`. The path is the project's Authorization Path.
        route("oauth/consent", "routes/oauth.consent.tsx"),
    ]),

    route("logout", "routes/logout.tsx"),

    // No /terms route: the terms are a dialog over the signup form, so reading
    // them cannot discard what has been typed. See components/terms-and-conditions-dialog.

    // Everything below is behind `requireSession` in the layout's loader, which
    // runs before any child loader.
    layout("routes/protected-layout.tsx", [
        route("dashboard", "routes/dashboard.tsx"),
        route("references", "routes/references.tsx"),
        route("library", "routes/library.tsx"),
        route("project", "routes/project.tsx"),
        route("project/:projectId", "routes/project.$projectId.tsx"),
        route("corpus", "routes/corpus/index.tsx"),
        route("corpus/:documentId", "routes/corpus/corpus.$documentId.tsx", [
            index("routes/corpus/corpus.$documentId._index.tsx"),
            route("documents", "routes/corpus/corpus.$documentId.documents.tsx"),
            route("structure", "routes/corpus/corpus.$documentId.structure.tsx"),
            route("analytics", "routes/corpus/corpus.$documentId.analytics.tsx"),
            route("activity", "routes/corpus/corpus.$documentId.activity.tsx"),
        ]),
        route("licenses", "routes/licenses.tsx"),
        route("licenses/:licenceId", "routes/licenses.$licenceId.tsx"),
        route("profile", "routes/profile.tsx"),
    ]),
] satisfies RouteConfig
