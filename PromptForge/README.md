# PromptForge 3.6.2
 
[Windows upgrade and changes](RELEASE-3.6.2.md)

**New in 3.6.2** — Use **Test Gemini.cmd** to check all five Gemini operations from Windows and save a shareable report. [Connect Gemini, Google and email](RELEASE-3.6.1.md).

Open **Write script** to create, import, repair or revise up to five coordinated files. Compare each script and download the whole set as a ZIP. Test each Gemini model individually from the owner dashboard. The orange arrow still builds a prompt locally.

Build, refine and save prompts for text, photography, video and game development. This release keeps the Week 14 React project, classic dark charcoal and orange palette, and local Node.js server. Its output is editable text. It doesn't render media or compile a game.

## First run

1. Stop older copies. If upgrading, back up your private profile first. Extract the entire ZIP and open **PromptForge**, the folder containing `package.json`, `server.cjs` and `dist`.
2. Install [Node.js 24 or newer](https://nodejs.org/) if needed. Run **Setup PromptForge.cmd**. Choose **N** for a local start with no key. Later use **Start PromptForge.cmd** or `npm start`. The compiled app is included.
3. Keep the terminal open. Use [http://127.0.0.1:5173](http://127.0.0.1:5173). Sign in the same way you did in 2.5. For a new private account use **Sign in → Create account** and keep the recovery key safe.
4. Select a studio, enter your goal, customize the brief and press Enter. Edit, download or save your prompt. **Quick** cleans text locally. Try **Improve with AI** only after following the Gemini guide.
5. To test every feature, open **Settings → Owner dashboard** and use the private owner code in the server window. Open **Plans**, choose a plan, then close the dashboard to test. **Full owner access** restores all features. Preview counters are separate. Actual AI calls always use provider allowance.

## Try the new editor

- [Walk through Prompt review, Compare and the shot timeline](WORKBENCH.md) with screenshots.
- Expand the idea field for a longer draft. In the expanded editor, Enter adds a line and Ctrl+Enter generates.
- Add details without an API key, compare your revisions and undo or redo changes.
- For a three-shot video, choose **Video → Customize → Deliverable → Timed storyboard**. Enter a duration and one action per line. Build the prompt and open **Shots**.
- Signed in with Gemini paused, choose **Improve with AI → Check saved results** for a local cache lookup. An exact match can be reused for zero credits.

## The $0 test

The packaged configuration works offline for drafting. Gemini begins paused, real payments are disabled and the app cannot automatically purchase service. Leave optional integrations off if you cannot verify their cost. Never attach a billing account to the Gemini project. PromptForge cannot check a Google account's billing status.

The default provider limit is **18 attempts per Pacific day for the entire installation**, including tests and failures. Individual plan balances can be higher. Do not sell these plans on this capacity. The free-only lock stays in place after month one.

## Guides

- [Windows setup and VS Code](SETUP-WINDOWS.md) · [Detailed shortcuts and optional sign-in](SETUP.txt)
- [Gemini and project verification](GEMINI-SETUP.md) · [Routing and credits](AI-ROUTER.md)
- [Plans, owner tools and teams](SUBSCRIPTIONS.md) · [Paddle sandbox](PADDLE-SETUP.md)
- [What changed and migration](PROMPTFORGE.md) · [Privacy and recovery](SECURITY.md)
- [Test report](TEST-REPORT.md) · [Before public launch](PRODUCTION-CHECKLIST.md)

For source edits use `npm ci`, then `npm run dev`. Stop the watcher before `npm run build`. Run `npm test` and `npm run lint` for validation. Use one server process per profile.
