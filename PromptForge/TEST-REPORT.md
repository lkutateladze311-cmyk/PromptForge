# PromptForge 3.6.2 test report

3.6 adds project file-count validation, safe filenames, cache separation, malformed-set refunds, per-model probes and filename-aware local review. Browser coverage includes previous release checks.

## Verified locally

| Check | Outcome |
| --- | --- |
| Fresh npm dependency installation, Vite production build, ESLint | Passed |
| Node test suite | 130 passed, 0 failed, 0 skipped |
| Studio and plan matrix | All 20 combinations passed with simulated provider responses |
| Limits and reservations | Shared daily quota, helper and owner calls, duplicate jobs, concurrent credits, cache isolation, cancellation, failure, 429 and interrupted work passed |
| Access control | Suspended accounts, owner unlock, separate preview balances, five-seat limit, invitation binding, roles and usage caps passed |
| Sign-in | Local registration, recovery, linking, identity collisions, one-time codes, Google and browser sessions tested with local or simulated identities |
| Billing | Signed sandbox fixtures, replay, cancellation, portal, recovery and disabled live-mode paths passed |
| Browser | Desktop and narrow layouts, theme, four studios, templates, import, shortcuts, edit, copy, download, save, reopen, apply, undo and owner preview checked in Chromium |
| Upgrade | A synthetic 2.5 account with existing session, saved project, prior credit and plan survived migration and restart. Private SQLite backup was created |
| Startup | Node server, URL capture used by VS Code, included build and React rebuild on edit checked locally |

## New checks for 3.1

- Thirteen editor tests cover local cleanup, non-English text preservation, large comparisons, undo and redo, restoring a brief, timing, missing numbers and game repair prompts.
- Five router tests cover paused cache reuse, expiration, mixed batches, automatic selection after a manual preference and unavailable model pins.
- Browser flows exercised the editor, rejected a long paste, applied and reversed a review detail, reloaded a draft, copied one shot and retrieved a four-stage simulated result with zero additional provider calls.
- Synthetic 3.0 and 2.5 profiles retained account sessions, projects, a Premium entitlement and a previously used credit.

## Reproduce

From the extracted project root with Node 24+ use a fresh test profile. Run `npm ci`, `npm run lint`, `npm run build` and `npm test`. Run `npm run preflight` to check the local configuration without contacting a provider. Use `npm start` for the packaged build or `npm run dev` for watched changes. Run one server at a time. Browser checks are additional to the included Node suite.

For a manual smoke test, create a local account and save a project in each studio. Close and restart, sign in again and edit a saved brief. Check the five plan previews and return to full owner access. With AI paused, use Quick. Confirm the AI balance is unchanged. On narrow screens check that the studio picker and dialogs remain reachable.

## Boundaries

The test machine ran Linux and Chromium. Actual Windows batch execution, OneDrive behavior, native VS Code UI, phone hardware and external provider accounts were not exercised. No real Gemini requests, OAuth logins, emails or Paddle transactions were sent. No live compatibility claim is made for any model. Model registration used published documentation. Request and response behavior used fixtures, including the conditional Live text check. Output quality and latency on Google's service remain unmeasured.

Owner approval and local safeguards cannot interrogate or disable billing for an external Google project. No free quota, sustained throughput, production availability or commercial readiness is guaranteed. See [launch checklist](PRODUCTION-CHECKLIST.md).

## 3.6.2 diagnostics

Added tests for the five-model probe, embedding payload, report redaction and Live quota errors. A simulated CLI run covers cancellation, five checked operations and the next run's shared minute limit. Live provider responses remain unverified.

## 3.6.1 provider checks

Chromium exercised saving Google credentials, granting free email approval, restarting, rejecting an invalid code, signing in with an eight-digit code, linking Google and preserving a saved project on the next login. Test doubles handled Google, Resend, Gemini HTTP and Live WebSocket traffic. Five sequential probes passed and a sixth was blocked locally. The suite covers key error redaction, stop conditions, port changes and configuration isolation.

## 3.6 script workspace

A simulated three-file Roblox response was edited, reopened, revised and compared in Chromium. The downloaded ZIP passed its CRC checks and contained the exact edited UTF-8 text. A two-file import selected the matching count. Dedicated Decision 2 and Embedding 2 checks used separate simulated responses. No user API key was used.

## Release archive checks

The previous 3.5 release included 114 Node tests. The release check uses simulated Gemini responses in Chromium for script generation, edit, compare, revision, file download, reopening, cache reuse and repair. The upgrade fixture checks 3.4 backup and rollback, local edits, .env and VS Code settings.

Earlier release checks follow. An earlier package passed the 100-test suite and Chromium flows. Development startup returned a page with a backend session token from a clean copy under a path containing spaces. The source updater and rollback were tested against 2.5 and 3.0 with edit detection, preservation of an existing .env and a custom VS Code launch configuration. Screenshots in the guides show synthetic test accounts.
