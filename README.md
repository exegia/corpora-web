<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/corpora-dark.svg">
    <img src=".github/assets/corpora-light.svg" alt="Corpora" width="320">
  </picture>

# corpora-web

Web companion app for Corpora.

</div>

## Stack

- **React 19** + **TypeScript**
- **React Router v8 — framework mode, SPA** (`ssr: false`): file-based route modules, typegen, loaders/actions available via `clientLoader`/`clientAction`, static output deployable anywhere
- **Bun** — package manager & script runner
- **Tailwind CSS v4** + **coss ui** (shadcn-style components in `app/components/ui`, Base UI primitives)
- **Vitest** + Testing Library (jsdom, `createRoutesStub`)
- **oxlint** for linting

## Getting started

```bash
make install
bun run dev
```

`make install` checks out the pinned `vendor/corpora-auth` submodule and builds its
bindings and React hooks before Bun installs the app. Use Git, Make, Bun and Node 24.
After pulling a new submodule revision, run `make install` again. To upgrade auth,
fetch its tags, check out a reviewed tag inside the submodule and stage the new
gitlink before running `make install`. Commit the pointer and any app lockfile changes together.

## Scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Dev server (`react-router dev`) |
| `bun run build` | Production SPA build → `build/client/` |
| `bun run preview` | Preview the production build |
| `bun run typecheck` | Route typegen + `tsc` |
| `bun run test` | Run tests once |
| `bun run test:watch` | Run tests in watch mode |
| `bun run lint` | Lint with oxlint |

## Structure

| Path | Purpose |
| --- | --- |
| `app/root.tsx` | HTML shell, error boundary, wraps everything in the sidebar layout |
| `app/routes.ts` | Route config |
| `app/routes/*.tsx` | Route modules: `/` (dashboard), `/references`, `/library`, `/project`, `/corpus` |
| `app/components/app-layout.tsx` | coss ui sidebar + header shell (renders `<Outlet />`) |
| `app/components/ui/` | Vendored coss ui components |
| `react-router.config.ts` | `ssr: false` (SPA mode) |

Route types are generated into `.react-router/` by `react-router typegen` (runs automatically in dev and `typecheck`).

## Branching, CI, and releases

Same deployment-not-package split as [corpora-ui](https://github.com/exegia/corpora-ui):
`main` publishes the app on GitHub Pages. Full details:
[`.github/WORKFLOW.md`](.github/WORKFLOW.md).

```
feat/add-tooltip ──PR──> dev ──(daily/manual)──> next ──cut──> release/vX.Y.Z ──PR──> main
                    (deleted on merge)         (preview)                    (prod + tag)
```

| Flow | What happens |
| --- | --- |
| `<type>/<slug>` → PR to `dev` | `guard` (branch name + conventional-commit PR title), `check` (typecheck, lint, test, build), and an AI review once the PR is ready for review |
| **Promote to next** (22:00 UTC or manual) | Opens `dev` → `next` with a version from line-count churn (`< 100` patch, `100–999` minor, `≥ 1000` major) and auto-merges after CI |
| Push to `next` | Cuts or refreshes `release/vX.Y.Z` (commits created through the GitHub API so they are signed); the draft PR into `main` is opened or updated |
| `release/vX.Y.Z` → PR to `main` | `guard` also asserts `package.json` matches the branch version; `package` uploads the production build as an artifact |
| Release PR merged | Publishes to GitHub Pages, tags `vX.Y.Z`, publishes a GitHub Release, syncs `main` back into `next` and `dev`, deletes leftover branches |

Exactly one release branch is in flight at a time. `main` takes PRs only from
`release/vX.Y.Z`; the ruleset requires the `guard`, `check` and `package`
checks. `dev` and `next` require `guard` and `check`.

Every CI step is a `make` target, so anything CI does can be reproduced
locally — `make ci` is what runs on a PR. `make help` lists the rest.

### One-time setup

```bash
gh auth login                          # if needed
make rulesets-apply
```

## GitHub Pages

The `Pages` workflow builds the SPA on pushes to `main` and publishes `build/client` on the `gh-pages` branch. Pages serves `corpora.exegia.co`. The custom 404 document loads the router at the requested URL, including nested corpus routes and the OAuth callback.

### Environment variables

This is a **client-only SPA**: every `VITE_*` variable that the code references is
**inlined into public JavaScript** at build time. Anyone can read it in the bundle.

- **Never** set a secret (service-role/secret key, GitHub token, OpenAI key) as a `VITE_*`
  variable — there is no server to hold it.
- They are **build-time**, not runtime: set them for the Build step and **redeploy**
  after any change.
- Values set in the Pages workflow take precedence over any local `.env`.

Set the public build values in GitHub repository Actions variables.

| Variable | Required | Notes |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | yes | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | yes | Publishable/anon key — browser-safe, protected by RLS |

The shared database schema, migrations and manual repairs are maintained in
[corpora-db](https://github.com/exegia/corpora-db). Its
[bootstrap guide](https://github.com/exegia/corpora-db/blob/dev/supabase/bootstrap/README.md)
covers fresh local installations and existing schemas. Superadmin controls
require the project ownership guard and a privately configured superadmin.
The database revision verified for this cutover is
[`f2de078`](https://github.com/exegia/corpora-db/tree/f2de0781d0a65445c938063348b7d41a989fb950).

Public catalogue reads may be anonymous; protected workspace operations require a live
Supabase session and the database's access policies.
The project corpus picker also requires the managed `/v1/projects/{project_id}/corpora`
API routes at `VITE_CORPORA_API_URL`. Deploy the API before enabling the web picker;
an unavailable API leaves the rest of the project page usable and displays an error.

Locally, `.env` is committed **encrypted by dotenvx** and decrypted at run time with the
private key in `.env.keys` (never committed). GitHub Pages builds use public Actions variables. Keep `.env` encrypted before committing
(`bunx dotenvx encrypt`) if you ever run `bunx dotenvx decrypt` to read it.

## Adding coss ui components

Components are vendored (copy-paste model). To add or update one:

```bash
bunx shadcn@latest add @coss/<component>
```

The `@coss` registry is configured in `components.json`. Import via aliases: `@/components/ui/*`, `@/lib/utils`, `@/hooks/*` (`@` → `app/`).
