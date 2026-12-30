# PromptForge 3.4

## Windows

1. Stop any previous server with Ctrl+C. Keep the old project and back up the local profile. Extract the entire ZIP into a fresh folder.
2. Double-click **Start 3.4.cmd** in the extracted folder. It opens the project launcher inside PromptForge. Node.js 24 or newer is required. The compiled app is included. No npm install is needed for normal use.
3. Keep the terminal open. Visit http://127.0.0.1:5173 and sign in. In VS Code open the inner folder with package.json if you prefer npm start.
4. If needed, use **Set up Gemini.cmd** in the inner folder with a replacement key. Revoke exposed keys. Keep billing disconnected. Only enable models you have verified as free for your project in Settings → Owner dashboard → Gemini. Repeat after restart or daily reset. Leave Live off until it passes its text check.

## Write a script

Enter a brief in any studio. Choose **Write script** in the composer to use the brief and its settings, or on a finished prompt to use the prompt text. Choose a format, review the input and usage, then confirm once. The script appears automatically. Copy it or download it before closing. If history is enabled, **Open last script** brings back the latest script in the current draft. Starting another draft replaces that shortcut.

- **Game** — Try “In Roblox Studio, award a player one point for touching a checkpoint. Debounce repeated touches for two seconds.” Select Roblox · Luau. Review the placement comments, then test in a separate Studio project.
- **Video** — Try “15-second nighttime bicycle ad, three shots, with one spoken line.” Choose Timed video for a written shooting script with timings.
- **Text** — Select Scene & dialogue, Python, JavaScript, Unity C# or Godot GDScript. The output is a single text or source file. PromptForge does not execute or validate generated code.

The arrow and Enter still build prompts locally. Improve with AI rewrites prompts. Quick cleans text locally. New scripts require Gemini, except when reusing an exact saved result.

## Waiting for Gemini

Keep the tab open. The elapsed time and stage update during generation. On cooldown the app rechecks local availability without calling Google. If generation failed, review the message and click Resume once when available. Refreshing cannot free up quota. A provider attempt may consume a request even on failure. Customer credits settle only on success. The provider meter reflects this local server's usage.

All five plan previews remain available. Scripts use a single pass. Paid AI and live checkout stay off. The server cannot see external billing changes. Keep the key private and verify free eligibility independently.
