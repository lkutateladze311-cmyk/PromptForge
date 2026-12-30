# PromptForge 3.6

## Run on Windows

1. Stop the previous server with Ctrl+C. Back up your local profile and keep the 3.5 folder. Use **Extract All** in a fresh folder.
2. Double-click **Start 3.6.cmd** next to the PromptForge folder. Leave the terminal open and visit http://127.0.0.1:5173. The production build is included. Node.js 24 or newer is required.
3. For VS Code, open the inner PromptForge folder that contains package.json. Use npm start to serve the compiled app. For development, install dependencies with npm ci and run npm run dev instead.
4. Sign in. Follow [Gemini setup](GEMINI-SETUP.md) before using AI. Replace any previously exposed key. A key from the server environment or the project .env can override the Windows profile key. Never paste a key into a script or brief.

## Make a project

Choose **Game → Write script → Roblox · Luau → 3**. Try this brief.

> Build a sprint system with a server script that checks stamina and enforces cooldowns, a LocalScript with keyboard and touch controls, and a shared settings module. Explain placement and testing in comments. Support respawning and clean up connections.

Check the estimate. Remove secrets or personal information and confirm only if eligible. Choose **Generate 3 scripts**. Leave the tab open. Cooldown status updates automatically. If a call fails, review the message and select Resume once the provider is available.

- **1** keeps the single-file editor. **2–5** requests a coordinated set in one pass. Code files share one language and runtime. Timed video can return separate scripts, and dialogue can return consecutive scenes.
- Select a file to preview, edit, compare or copy it. **Save file** downloads the active file. **Download ZIP** saves all current files, including edits, locally. On phones, swipe the file strip to reach other files.
- **Revise all with AI** loads the current set for a fresh confirmation. Compare matches earlier files by name. When history is on, **Open last script** reopens the current draft's latest result. Download before leaving or switching drafts.
- To continue later, extract your generated ZIP. Choose **Import files** and select up to five UTF-8 scripts with the same extension. Use short unique names starting with a letter. For Roblox, use names such as Sprint.server.luau, Controls.client.luau and Config.luau. Pick **Fix bugs** or **Revise** and describe the change.
- A set has a combined 30,000-character limit including file separators. Ask for a smaller feature if the model runs out of space. File checks cover structure and selected common issues. They cannot prove that code works. Review it and test in a separate project.

## Test Gemini access

In **Settings → Owner dashboard → Gemini**, select only models you have verified as free for the exact key's unbilled project. Enable the selection and test each model individually. Every test uses one provider request, even when the account has full owner access. No checks run automatically.

| Model | What the button checks | Script generation |
| --- | --- | --- |
| Hydrogen | Exact text reply | Technical work and Free plan scripts |
| Helium | Exact text reply | Creative scripts and eligible manual selection |
| 4 Live | Exact text-only reply within the compatibility window | Short general assistance only |
| Decision 2 | Correct technical classification | Classification only |
| Embedding 2 | Numeric vector response | Semantic search only |

The dashboard reports the last call for each model for the current provider day. A past success cannot guarantee current availability or project billing. Keep Live off after a failed check. Confirm again after restarting or at the daily reset. If free access is uncertain, keep AI paused.

All five plans remain. A new set uses one generation request and one customer credit on success. Invalid or incomplete file sets leave credits untouched. Provider attempts still count. Exact cache hits can be reused without another request. Paid fallback and real checkout stay disabled. Local edits and ZIP export work without contacting Google.
