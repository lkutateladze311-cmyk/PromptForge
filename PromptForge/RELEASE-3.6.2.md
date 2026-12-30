# PromptForge 3.6.2

## Run a live check on Windows

1. Stop your old copy with Ctrl+C. Keep its folder. Use **Extract All** on the new ZIP. Use Node.js 24 or newer.
2. In [Google AI Studio](https://aistudio.google.com/apikey), revoke any exposed key. Use a replacement from a dedicated Free tier project with no linked billing. Check all five models have free access there. Keep AI paused if unsure.
3. If your replacement key is already in the Windows PromptForge profile, double-click **Test Gemini.cmd** beside **Start 3.6.2.cmd**. To use a private .env in another folder, drag the folder containing that file onto **Test Gemini.cmd**. A key set in the server environment takes precedence, followed by the selected .env and then the private profile.
4. If the key is missing, open the inner PromptForge folder, run **Set up Gemini.cmd**, save the replacement in Notepad and rerun the check. Never send your key or .env file to anyone.
5. Check the source shown in the terminal. Type **FREE** only after confirming the project has no billing and all five operations have free capacity. Pressing Enter without confirmation cancels. This test uses up to five real provider requests, with no customer credit deduction. There are no automatic retries or substitutions.
6. Find **Gemini-check-<timestamp>.txt** alongside the launcher. The report includes fixed model names, times, local error codes and troubleshooting advice. It excludes prompts, user identifiers, keys, provider messages and local paths.

## Understand the result

| Model | Test |
| --- | --- |
| Hydrogen and Helium | Each must return a short exact text reply |
| Gemini 4 Live | Text-only WebSocket response within the compatibility window |
| Decision 2 | Classification of a sample programming task |
| Embedding 2 | Finite numeric vector from a sample sentence |

Passed confirms this operation at the time of the test. A failed request may signal a temporary provider issue or a configuration problem. Blocked locally and Skipped mean that the model was not tested. Shared quota or access errors can stop later checks. If the project has fewer than five free attempts left, use the individual controls instead.

The tester uses the same local SQLite quota ledger as the app. A full set of checks can use the entire minute allowance. It never unpauses the app, changes accounts or edits billing. Run **Start 3.6.2.cmd** for the app. In **Settings → Owner dashboard → Gemini**, enable only confirmed free models. Live still requires a passing check in the current server session. If the standalone tester already used your quota, wait for capacity before another request. You can instead run the checks in the dashboard and choose **Save diagnostic report** to avoid repeating them.

## Changes

The embedding request now includes the model resource in the body. Live distinguishes setup errors, WebSocket failures, quota responses and interruptions. The standalone tester shares the dashboard's probe and validation code. For Google and email sign-in see [the connection guide](RELEASE-3.6.1.md).

The packaged tests use local fixtures. The developer workspace did not have the owner's private replacement key. No live model success is claimed.
