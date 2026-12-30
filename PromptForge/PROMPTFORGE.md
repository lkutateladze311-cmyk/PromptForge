# What's new in 3.1

This update keeps the same four studios, original colors, 330 templates, subscription entitlements, local SQLite profile and free-only provider limits. No new package or external service is required.

- **Local review and comparison** in `src/Review.jsx`, `src/review.mjs`, `src/editing.mjs` and `src/Workbench.css`. Revisions preserve the brief, fields and output together. Word comparisons fall back to larger changed passages for long text.
- **Studio improvements** in `src/Studio.jsx`, `src/prompts.mjs`, `src/game.mjs`, `src/quality.mjs` and `src/timing.mjs`. Expanded writing, paste protection, timed stories, per-shot copy and focused game maintenance instructions.
- **Credit controls** in `src/jobs.cjs`, `src/cleanup.mjs` and `src/Workflow.jsx`. Quick works on the device. Route checks include all batch routes and minute limits. Cached replays work with generation paused.
- **Integration and tests** in `src/App.jsx`, `src/ui.jsx`, `tests/workbench.test.cjs` and `tests/gemini.test.cjs`. The updater recognizes 3.0 and preserves modified files.

For a 3.0 installation, stop the old app and make a private copy of the profile before starting 3.1. Use the same Windows user, browser address and sign-in. Existing 3.0 databases require no new schema migration. The automatic pre-3.0 snapshot only runs for older databases.

## Changes from 2.5 to 3.0


The React entry point, Vite build, local server, existing SQLite account IDs, sign-in flows and Classic Week 14 theme remain. An extracted copy runs without changing your original project folder. It will use the same private data profile under the same operating system user.

## Where to edit

| Area | Main files |
| --- | --- |
| App shell, studio controls and styling | `src/App.jsx`, `src/Studio.jsx`, `src/Account.jsx`, `src/Forge.css` |
| Improvement dialog, owner and team tools | `src/Workflow.jsx`, `src/Owner.jsx`, `src/Team.jsx` |
| Local prompts, analysis and catalog | `src/prompts.mjs`, `src/game.mjs`, `src/quality.mjs`, `src/collections.cjs`, `src/library.cjs`, `src/templates.mjs` |
| Server, sessions, startup and data upgrade | `server.cjs`, `src/platform.cjs`, `src/accounts.cjs`, `src/workspace.cjs` |
| Gemini selection, limits and jobs | `src/ai.cjs`, `src/models.json`, `src/router.cjs`, `src/quota.cjs`, `src/jobs.cjs` |
| Plans and sandbox | `src/plans.json`, `src/billing.cjs` |
| Build and installation | `package.json`, `package-lock.json`, `.env.example`, `scripts/`, Windows launchers and `dist/promptforge/` |
| Verification | `tests/` and [test report](TEST-REPORT.md) |

The old single-model configuration is replaced with a server allowlist, explicit free-project confirmation, provider quotas and customer credit reservations. The router can stop without losing an edited prompt. All AI and sandbox operations remain optional.

## Migration

Back up your profile with the server stopped. See [Security](SECURITY.md). The existing accounts, projects, history and legacy usage stay in SQLite. The server creates missing tables and indexes on startup. Signed-in projects use their original account IDs. Browser-only saves still need the original browser and address.

For the optional source update, extract into a separate directory first. Follow **Update Week 14.cmd** only for an existing supported project. Review the path and backup location before confirming. If modified source triggers a conflict, keep the original and compare manually. Restoring code and restoring data are separate operations.

For older accounts that only had permanent invitation codes, verify the owner's identity first. Use **Migrate old account.cmd** on the same computer and profile before registering the address. This assigns a verified owner's chosen mailbox to the existing account ID. The user must still receive and enter a code. Do this only with the optional free mailbox service already working. A previously assigned address cannot be reassigned. There is no automatic account merging.

The included sign-in PDF and editor images are reference material from earlier builds. Use [Windows setup](SETUP-WINDOWS.md) for the current email gate and [Gemini setup](GEMINI-SETUP.md) for the current model workflow.
