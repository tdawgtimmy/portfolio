# 5. Enforced quality gates in CI

- **Status:** Accepted
- **Date:** 2026-08-07

## Context

Performance and accessibility on a personal site decay silently. Nobody notices a 300 KB
font or a contrast regression until it has been live for six months. A budget that is
written down but not enforced is a comment.

## Decision

CI runs four independent jobs in parallel on every pull request, all required to merge:

1. **Lint and types** — Biome (one tool for lint *and* format, so there is no
   ESLint/Prettier boundary to arbitrate) plus `astro check`.
2. **Unit tests** — Vitest over `src/lib`, the pure logic worth testing in isolation.
3. **E2E and accessibility** — Playwright against the *production build*, including
   axe-core assertions at WCAG 2.1 AA on every route. Violations fail the build.
4. **Performance budget** — Lighthouse CI, asserting performance ≥ 0.95 and accessibility,
   best-practices and SEO at 1.0, with explicit LCP and CLS ceilings.

Deployment is a separate workflow: preview deployments per pull request, production on
merge to `main`, and a `repository_dispatch` entry point for CMS-triggered rebuilds.

## Consequences

- A pull request that makes the site slower cannot merge without an explicit budget change,
  which is itself reviewable.
- CI takes a few minutes rather than seconds. Acceptable for a site that deploys a handful
  of times a week.
- The Lighthouse thresholds are strict enough that a genuinely necessary regression will
  require editing `lighthouserc.json`. That edit showing up in a diff is the point.
