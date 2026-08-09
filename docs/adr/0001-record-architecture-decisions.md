# 1. Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-08-07

## Context

This repository is both a product and a work sample. The reasoning behind a choice is
usually more interesting than the choice itself and should be recorded.

## Decision

Record every architecturally significant decision as a short, numbered, immutable
Markdown file in `docs/adr/`, following a common format.

A decision is architecturally significant if reversing it would touch multiple parts of the
system or change how the site is built, deployed, or authored. Example: choosing where content lives. Choosing a font is not.

ADRs are never edited after acceptance. When a decision changes, a new ADR is written that
supersedes the old one and the old one's status line will be updated to point at it.

## Consequences

- The trade-offs behind the stack are legible to a reader.
- The PR template asks whether an ADR is needed to ensure the habit survives.
- One file per significant decision is a small recurring cost.
