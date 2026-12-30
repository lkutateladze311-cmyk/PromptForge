# Gemini setup for a zero-dollar trial

## 1. Verify eligibility before connecting

Visit [Google AI Studio projects](https://aistudio.google.com/projects) and choose a dedicated **Free tier** project. Check that it has **no linked billing account**. Avoid paid projects with promotional credit. If the tier, region, model availability or billing status is unclear, keep AI paused. Do not enter a payment method or accept a paid upgrade.

Review [pricing](https://aistudio.google.com/docs/pricing), [terms](https://aistudio.google.com/docs/terms), [billing](https://aistudio.google.com/docs/billing) and your [actual limits](https://aistudio.google.com/rate-limit). Use free services only for eligible professional use by adults in supported regions. Do not offer the unpaid API to end users in the EEA, UK or Switzerland. Google may review or use unpaid service inputs and results to improve products. Use synthetic examples. Keep private, personal and confidential material local.

## 2. Save the owner key privately

1. Stop the server with Ctrl+C. Run **Set up Gemini.cmd**. This opens [AI Studio keys](https://aistudio.google.com/apikey) and a local Notepad file.
2. Create a key in the verified project. Paste only the value immediately after `GEMINI_API_KEY=` in the file. Save and close Notepad. The file is `%LOCALAPPDATA%\PromptForge\gemini.env`. It stores the secret in plain text outside the source tree.
3. Alternatively use the server environment or a private `.env` beside package.json. A nonempty server value overrides the profile key. Never use the VITE_ prefix, share a screenshot, copy the secret into a prompt or put it under public/.
4. Run **Check Configuration.cmd**. This offline check recognizes a possible key format. Only a request can test access. **Start PromptForge.cmd** starts the server.

## 3. Confirm and test

1. Sign in. Open **Settings → Owner dashboard** and enter the **Private owner code** from this server window.
2. Under **Gemini**, select only models included free for this key's project. Begin with Hydrogen. Add Helium for advanced creativity and multi-pass work. Confirm the displayed conditions and choose **Enable until restart or daily reset**. The app cannot independently read project billing.
3. Choose **Test text · 1 provider request** beside Hydrogen. One tiny synthetic check spends provider capacity. If it passes, try a short non-sensitive brief and a single Balanced improvement. Inspect the result before applying it.
4. For Live, select it alongside Hydrogen, confirm again and run its own **Test live text**. Only an exact, timely text response enables Live routing. If it fails, leave Live off. Selecting a different model set, restarting or reaching midnight Pacific requires fresh verification.
5. Keep Decision 2 and Embedding 2 off until wanted. Use **Test classification** and **Test embedding** for individual checks. Each uses one provider request with sample input. Classification and related-project search can send text and use additional requests. Check **Overview** for remaining capacity. Use **Pause AI** before changing a key, project access or billing.

**Test selected models** runs each enabled check in sequence after confirmation. Five tests may fill the entire minute allowance. Review the active key source in the dashboard if you replaced a key and still see errors.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| Missing or invalid key | Remove hidden characters and quotes pasted with the key. Check for `.env.txt`, duplicate values or an old environment variable. Restart. |
| AI paused | Confirm the current project and selected models. Check the daily reset, local mode and free-only settings. |
| 400, 401 or 403 | Recheck key, API restrictions, request compatibility, account eligibility and region. Avoid repeated tests. |
| 404 or failed Live check | Deselect the unavailable route and use a supported verified model or Quick. |
| 429 or exhausted capacity | Stop. Wait for provider reset or cooldown. Local editing still works. |
| Network error, 5xx, incomplete response | Keep your draft. Check service availability before trying again. A dispatch still counts toward the provider cap. |

PromptForge cannot see other applications' usage. Reserve the project for this one installation and lower the local limits if Google shows smaller allowances. No key or paid service is needed for local work.

## Owner dashboard reference

This example shows the local test profile before activation. Select **Manage Gemini** to review the project. The counter includes every account.

![Owner dashboard with AI paused and zero of 18 provider requests used](docs/Owner-3.0.png)
