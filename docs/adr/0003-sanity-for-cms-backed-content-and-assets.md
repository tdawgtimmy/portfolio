# 3. Sanity for CMS-backed content and assets

- **Status:** Accepted
- **Date:** 2026-08-07

## Context

Case studies carry screenshots — many of them, at several sizes, replaced often. Binary
assets in git are a known bad trade: clones get slow, diffs are useless, history grows
permanently, and rewriting it later is painful.

Text content is a different problem. Prose benefits from review in a pull request and does
not need an editor UI.

## Decision

Split content by its actual characteristics rather than putting all of it in one place:

| Content            | Home         | Why                                             |
| ------------------ | ------------ | ----------------------------------------------- |
| Case studies       | Sanity       | Heavy assets, edited often, needs an editor UI   |
| Notes, page copy   | MDX in repo  | Reviewable in a PR, no assets, no round-trip     |

Use Sanity specifically, over Contentful, Storyblok, and self-hosted Payload:

- Its asset CDN does on-the-fly transforms, so one uploaded screenshot serves every
  breakpoint and format. Nothing image-shaped is ever committed.
- The Studio is TypeScript in this repo (`apps/studio`), so the content model is reviewed
  in pull requests like any other code, and `sanity typegen` derives types from it.
- Its free tier covers a portfolio's traffic, and there is no server to run — unlike
  Payload, which would have meant a database and a deploy target for a personal site.

Alt text is required at the schema level in the Studio *and* validated by Zod at build
time. Two enforcement points, because an image without alt text should never reach a page.

## Consequences

- A dependency on a hosted third party for part of the content. Mitigated by Sanity's
  export tooling (`sanity dataset export`) and by the site building fine without it.
- Two places to look when content is wrong. The split rule above makes it deterministic.
- Contributors without Sanity credentials still get a working build (ADR 4).
