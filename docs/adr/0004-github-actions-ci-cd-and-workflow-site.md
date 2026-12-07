# 0004: GitHub Actions CI/CD and Informative Workflow Site

- **Status:** Accepted
- **Date:** 2026-12-07

## Context

Manual `firebase deploy` from a developer laptop is error-prone and provides no automated validation or PR preview. Additionally, visibility into what CI/CD workflows exist, how deployment works, and whether recent runs succeeded is valuable for an experimental infrastructure project.

## Decision

1. Add two GitHub Actions workflows in `.github/workflows/`:
   - `ci.yml`: Runs on all pushes and pull requests to validate JSON files (`firebase.json`, `.firebaserc`), JavaScript syntax (`node --check`), required static files, and ADR index consistency.
   - `firebase-hosting.yml`: Uses `FirebaseExtended/action-hosting-deploy@v0` with `FIREBASE_SERVICE_ACCOUNT_STATUS_MK` to deploy PR previews and publish `main` to `https://status-mk.web.app`.
2. Build an **informative workflow site** at `/workflows` (`public/workflows/index.html`) that documents the CI/CD pipeline stages and fetches live workflow definitions and recent run statuses from the public GitHub REST API (`api.github.com/repos/kreier/status-mk/actions/...`).

## Consequences

- **Positive:** Automated quality gates on every commit, zero-friction deployments from `main`, and a transparent live CI/CD dashboard directly on the hosted site.
- **Negative:** Requires configuring the `FIREBASE_SERVICE_ACCOUNT_STATUS_MK` secret in GitHub repository settings for automated deploys. The `/workflows` live run viewer is subject to GitHub's unauthenticated public API rate limit (60 requests/hour per client IP), handled gracefully with clear fallback/cached display.
