# 4. The build must not require credentials

- **Status:** Accepted
- **Date:** 2026-08-07

## Context

Introducing a CMS creates a failure mode that is easy to miss until it bites: `git clone
&& pnpm install && pnpm dev` stops working for anyone who does not hold credentials. That
includes a recruiter or engineer cloning the repo to look at it, a fork, and pull requests
from outside the repository, where GitHub does not expose secrets to the workflow.

## Decision

Treat Sanity credentials as optional at build time. When `PUBLIC_SANITY_PROJECT_ID` is
absent, the Sanity client is `null`, the content loader logs a warning and yields an empty
collection, and pages render an explanatory empty state.

The build never fails for want of a credential. It only fails when content that *was*
fetched is malformed — which is a real error worth stopping on.

## Consequences

- A clean clone runs and looks sensible with no setup.
- CI on a fork's pull request stays green and still catches lint, type, test, and
  accessibility regressions.
- The trade-off: a misconfigured production deployment publishes a site with an empty work
  section rather than failing loudly. Guarded by CI treating the environment variable as a
  repository variable, and by the E2E suite asserting the routes render.
