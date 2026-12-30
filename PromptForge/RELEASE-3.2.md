# PromptForge 3.2

## Windows upgrade

1. Stop the old server with Ctrl+C. Back up your existing project and profile. Keep 3.1 intact.
2. Extract All into a fresh folder. Open the inner PromptForge folder containing package.json. Use the same Windows account to keep your local profile.
3. Replace any exposed Gemini key in Google AI Studio. Keep billing disconnected. Use Set up Gemini.cmd or privately transfer your reviewed .env with the replacement key into the folder containing package.json.
4. Run Start PromptForge.cmd or open that folder in VS Code and run npm start. Open http://127.0.0.1:5173.
5. Go to Settings → Owner dashboard → Gemini. Confirm free access independently for each selected model before enabling it. Leave unverified models off. Live requires a successful text check. Repeat confirmation after restart or daily reset.

## Try it

Enter an idea and select Improve with AI. Review the route and use one pass to conserve quota. Leave forced regeneration off to allow cache hits. The arrow still builds locally.

The dashboard shows recent model outcomes. A temporary provider failure starts a countdown. Wait before resuming manually. A new provider attempt can consume quota even when no customer credits are charged. Automatic routing considers recent failures within plan limits. Hydrogen has up to 120 seconds to respond.

All five plans remain available for preview. Paid AI and real checkout remain disabled. The server cannot verify Google's billing configuration. Provider tests in this release use simulated replies.
