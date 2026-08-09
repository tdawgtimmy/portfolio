# 2. Astro as the site framework

- **Status:** Accepted
- **Date:** 2026-08-07

## Context

The site is content-driven: a handful of static routes, a set of case studies, and some
prose. It has almost no client-side interactivity. It must load fast on a phone on a bad
connection, because that is where a lot of it will be read.

Candidates were Astro, Next.js, and a hand-rolled static generator.

## Decision

Build the site with Astro 5 in `output: 'static'` mode.

The deciding factor is the default: Astro ships zero JavaScript unless a component
explicitly opts in via an island. Next.js can be tuned to a similar place, but its default
is a React runtime on every page, and defaults are what a codebase drifts back towards.

Astro's Content Layer also treats a remote CMS and local MDX as the same kind of thing
(see ADR 3), which removes a whole category of glue code.

## Consequences

- Interactive components are possible but deliberate — adding one is a visible decision.
- The framework is less familiar to reviewers screening specifically for React depth. That
  is mitigated by the islands architecture remaining available, and by this ADR.
- `output: 'static'` means CMS edits require a rebuild. Accepted: builds take well under a
  minute and are triggered automatically by webhook (ADR 5).
