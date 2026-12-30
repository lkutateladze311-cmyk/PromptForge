# PromptForge 3.3

## Windows upgrade

Stop the old server with Ctrl+C. Keep your existing 3.2 folder and back up your PromptForge profile. Extract this release into a new folder. Open the inner PromptForge folder containing package.json in VS Code. Run Start PromptForge.cmd or use npm start. If you used a private .env, transfer your own reviewed configuration into the new folder, or run Set up Gemini.cmd with your replacement API key. Never share the key or owner code. Use the same Windows account to access your existing profile. Open http://127.0.0.1:5173.

## AI workflow

- The studio displays the shared daily free request balance, with a manual refresh. This is PromptForge's local counter; it cannot inspect usage from other apps in your Google project.
- The refinement dialog automatically previews the local route, cache, and quota after a short pause. It doesn't contact Gemini until you confirm generation.
- Insufficient minute capacity displays a cooldown. No automatic AI retry occurs after a temporary failure.
- Exact cached responses from permitted fallback routes are reusable without another call, subject to the original request, account, workspace, plan and cache settings.
- A failed request updates the displayed balance. Failed provider calls may count against provider quotas; customer credits remain protected.
- The direct Improve with AI action is also available when editing a previously generated brief.

Keep billing disconnected and confirm the free tier for each model in Settings → Owner dashboard → Gemini each time the server restarts or the daily approval resets. Live still requires a compatible text test. Google may apply different quota limits. Paid AI, real Paddle checkout, and paid hosting remain disabled or out of scope. All five plan previews and local studio workflows remain included.

Tests use simulated provider credentials and responses. Real Google sign-in, email delivery and Gemini availability require your own configuration and testing.
