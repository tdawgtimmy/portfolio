# Portfolio

Personal site and case-study portfolio. Static Astro front end, Sanity for CMS-backed
content and image hosting, deployed to Cloudflare Pages.

[![CI](https://github.com/tdawgtimmy/portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/your-github-username/tdawgtimmy/actions/workflows/ci.yml)

## Architecture

```
                 ┌──────────────────┐
   editor  ───▶  │  Sanity Studio   │  apps/studio — schema as TypeScript
                 └────────┬─────────┘
                          │ publish
                          ▼
                 ┌──────────────────┐
                 │  Sanity Content  │  documents + asset CDN (screenshots)
                 └────────┬─────────┘
                          │ GROQ, at build time
                          ▼
   MDX  ──────▶  ┌──────────────────┐
 (in repo)       │   Astro build    │  apps/web — content layer validates
                 └────────┬─────────┘  everything through Zod
                          │ static output
                          ▼
                 ┌──────────────────┐
                 │ Cloudflare Pages │  previews per PR, prod on main
                 └──────────────────┘
```

Content lives in two places on purpose — see
[ADR 3](docs/adr/0003-sanity-for-cms-backed-content-and-assets.md):

| Content          | Home        | Why                                            |
| ---------------- | ----------- | ---------------------------------------------- |
| Case studies     | Sanity      | Heavy assets, edited often, needs an editor UI |
| Notes, page copy | MDX in repo | Reviewable in a PR, no round-trip for a typo   |

### Why these choices

Short, numbered ADRs in [`docs/adr/`](docs/adr/):

1. [Record architecture decisions](docs/adr/0001-record-architecture-decisions.md)
2. [Astro as the site framework](docs/adr/0002-astro-as-the-site-framework.md)
3. [Sanity for CMS-backed content and assets](docs/adr/0003-sanity-for-cms-backed-content-and-assets.md)
4. [The build must not require credentials](docs/adr/0004-the-build-must-not-require-credentials.md)
5. [Enforced quality gates in CI](docs/adr/0005-enforced-quality-gates-in-ci.md)

## Getting started

Requires Node 22+ (`.nvmrc`) and pnpm via corepack.

```bash
corepack enable
pnpm install
cp .env.example .env      # optional — the site builds without it
pnpm dev                  # http://localhost:4321
```

The site builds and runs with no Sanity credentials: the work section renders an empty
state and everything else works. That is deliberate ([ADR 4](docs/adr/0004-the-build-must-not-require-credentials.md)).

### Connecting Sanity

```bash
pnpm --filter studio exec sanity init --project-plan free
```

Put the project ID it prints into `.env` as both `PUBLIC_SANITY_PROJECT_ID` and
`SANITY_STUDIO_PROJECT_ID`, then:

```bash
pnpm dev:studio           # http://localhost:3333
```

The repo keeps a single `.env` at the root, but the Sanity CLI only looks inside
`apps/studio`. The Studio's scripts bridge that with Node's
`--env-file-if-exists=../../.env`, which puts `SANITY_STUDIO_*` into the real
environment before the CLI starts. That is the only place it can go: the Studio
bundles `sanity.config.ts` for the browser, so the config cannot read a file
itself, and Vite inlines those variables from the environment at server start —
anything a config module assigns to `process.env` is too late. Real environment
variables still take precedence, so CI, which sets them directly, is unaffected.

For deployments, set these as **repository variables** (not secrets — they are public
identifiers) in GitHub: `PUBLIC_SANITY_PROJECT_ID`, `PUBLIC_SANITY_DATASET`,
`PUBLIC_SITE_URL`.

### Rebuilding when content is published

In Sanity's dashboard, add a webhook targeting the GitHub `repository_dispatch` API with
event type `cms-publish`. The `Deploy` workflow listens for it, so publishing in the Studio
redeploys the site without a commit.

## Commands

| Command           | What it does                                        |
| ----------------- | --------------------------------------------------- |
| `pnpm dev`        | Astro dev server                                    |
| `pnpm dev:studio` | Sanity Studio locally                               |
| `pnpm build`      | Production build to `apps/web/dist`                 |
| `pnpm check`      | Lint + format + typecheck                           |
| `pnpm lint:fix`   | Biome, with fixes applied                           |
| `pnpm format:fix` | Prettier, with fixes applied                        |
| `pnpm test`       | Vitest unit tests                                   |
| `pnpm test:e2e`   | Playwright E2E + axe accessibility, on a real build |

## Repository layout

```
apps/web/            Astro site
  src/content.config.ts   collection definitions — the CMS/MDX seam
  src/lib/sanity/         client, GROQ queries, Zod schemas, content loader
  tests/unit/             Vitest
  tests/e2e/              Playwright, incl. axe accessibility assertions
apps/studio/         Sanity Studio — content model as TypeScript
docs/adr/            Architecture decision records
.github/workflows/   CI, deploy, studio deploy
```

## Quality gates

Every pull request must pass, in parallel:

- **Lint and types** — Biome, Prettier, `astro check`
- **Unit tests** — Vitest
- **E2E and accessibility** — Playwright on the production build, axe at WCAG 2.1 AA,
  Chromium and mobile WebKit
- **Performance budget** — Lighthouse CI: performance ≥ 0.95, accessibility /
  best-practices / SEO at 1.0, LCP ≤ 1.5 s, CLS ≤ 0.02

Thresholds live in [`lighthouserc.json`](lighthouserc.json). Raising one requires a diff.

## Before going live

- [ ] Replace `Your Name`, role, and socials in `apps/web/src/config.ts`
- [ ] Replace `@your-github-username` in `.github/CODEOWNERS` and the badge above
- [ ] Set `PUBLIC_SITE_URL` (`robots.txt` and the sitemap follow it automatically)
- [ ] Create the Cloudflare Pages project (`portfolio`) and add `CLOUDFLARE_API_TOKEN` /
      `CLOUDFLARE_ACCOUNT_ID` secrets
- [ ] Enable branch protection on `main` requiring the four CI checks
- [ ] Enable Renovate on the repository

## License

Code MIT. Content and images © Timothy Major, all rights reserved.
