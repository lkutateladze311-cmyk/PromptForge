# PromptForge 3.5

## Start on Windows

1. Stop the older server with Ctrl+C. Keep your 3.4 folder and back up the local profile. Use **Extract All** to unpack this release into a new folder.
2. Double-click **Start 3.5.cmd** beside the PromptForge folder. The compiled app is included. Use Node.js 24 or newer. No npm install is needed for normal use.
3. Leave the terminal open and visit http://127.0.0.1:5173. In VS Code, open the inner PromptForge folder containing package.json to use npm start.
4. For new AI requests, use **Set up Gemini.cmd** in the inner folder if needed. Revoke any exposed keys and use a replacement. Keep billing disconnected. Only enable models with verified free access on that exact project in **Settings → Owner dashboard → Gemini**. Confirm again after a restart or daily reset. Leave Live off until its text test succeeds.

## Write your first file

Choose **Write script** in the composer or on a generated prompt. The orange arrow builds a local prompt. **Improve with AI** edits a prompt. **Write script** produces a single editable source file, timed shooting script or scene.

- **Create** starts from a brief. For example, choose **Roblox · Luau → Server Script** and enter “Give a player one point when they touch the Checkpoint part in Workspace. Limit rewards to once every two seconds per player. Include setup instructions and a two-player test in comments.”
- **Fix bugs** works with code. Use **Import file** or paste your code, select Fix bugs and add the exact error and expected behavior. Import supports UTF-8 text up to 30,000 characters and opens in Revise mode. Remove personal information, keys and confidential content before sending.
- **Revise** takes an existing script and an editing direction. For example, choose **Timed video → 15 seconds** and ask to shorten a scene while keeping the final shot. The duration menu takes priority over timing in the brief.

Choose the intended runtime or style. Check the usage estimate and consent before generating. Keep the tab open while the result appears. A cooldown updates automatically. After a failed attempt, click **Resume** once when available. Refreshing does not restore provider quota.

## Review before using

1. Read the numbered **Preview**. Local checks can flag issues like using LocalPlayer in a server Script, browser globals in Node.js or gaps in shot timings. They do not prove correctness.
2. Use **Edit** to make changes locally and **Compare** to check them against the source or original generation. **Reset edits** restores the generated version. **Revise with AI** uses the edited version as input and requires a new confirmation.
3. Copy or download the current text. The Node.js targets use .mjs for ESM and .cjs for CommonJS. If history is enabled, **Open last script** reopens the latest script in this tab's current draft. Download before closing or starting over to keep a separate copy.
4. Read the code and test in a separate project. PromptForge does not run it. A system that needs multiple files may require additional components and setup.

## Free usage

All five plan previews remain available. Scripts use one pass. Changing the task, target settings or source changes the cache key. Older 3.4 script results are kept separate. An exact cache hit can avoid a new generation. Editing and local checks use no provider calls.

Gemini starts paused. The installation shares provider limits across accounts including the owner. Failed requests may consume provider quota, but customer credits settle only on success. Paid AI and real checkout remain disabled. The app cannot verify external billing or model availability. Keep AI paused if unsure.
