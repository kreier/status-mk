# 0003: Agentic Repository Structure and Centralized Configuration

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

The repository is designed to be easily adjusted and extended by both human maintainers and AI coding agents (e.g., adding new service links, changing the VM IP, or updating UI components). Without clear conventions, agents risk duplicating configuration across HTML files, breaking clean URLs, or introducing unnecessary tooling.

## Decision

Adopt an **agentic repository layout**:
1. **`AGENTS.md`** at the repository root defining the architecture, file map, coding standards (no XSS via `innerHTML`, zero-build static assets), and verification commands.
2. **Centralized `public/config.js`** holding the VM IP, API base URL, GitHub repository slug, and the structured `links` array rendered on the landing page.
3. **`docs/adr/`** for recording architectural decisions and trade-offs.

## Consequences

- **Positive:** Any agent or contributor can immediately understand how to add a link or update the VM IP in one file (`public/config.js`), and knows the exact verification steps before committing.
- **Negative:** Requires keeping `AGENTS.md` and `docs/adr/README.md` in sync when structural changes occur.
