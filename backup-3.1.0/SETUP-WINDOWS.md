# Run PromptForge on Windows

## Open the correct folder

1. Close any older server with Ctrl+C. Back up the profile as described in [Security](SECURITY.md) before upgrading. Keep your old project.
2. Right-click **PromptForge-3.1-Complete.zip → Extract All**. A short local path such as `C:\Projects` works. Open the inner **PromptForge** folder.
3. Install [Node.js](https://nodejs.org/) version 24 or newer. Reopen VS Code or PowerShell after installation.
4. Double-click **Setup PromptForge.cmd**. Answer **N** to use the local app immediately. Answer **Y** only for the [optional Gemini setup](GEMINI-SETUP.md).
5. Keep the console open and go to [http://127.0.0.1:5173](http://127.0.0.1:5173). Use **Start PromptForge.cmd** on subsequent starts. Closing the server stops the app.

## Fix npm ENOENT

If you extracted into `week-01\react`, the file may actually be in `react\PromptForge`. In your current PowerShell terminal run the first command to locate the correct project.

```powershell
Get-ChildItem -Path . -Filter server.cjs -Recurse -File | Select-Object FullName
```

Use the folder containing both `server.cjs` and `package.json`. For example, when starting in `react` with the layout above, run

```powershell
Set-Location -LiteralPath '.\PromptForge'
Get-Item .\package.json, .\server.cjs
node --version
npm.cmd start
```

If no such files appear, extract the full ZIP first. Do not create an empty package.json. You can run the packaged app without downloading packages. `npm.cmd` also works where PowerShell blocks the npm.ps1 wrapper.

## See it inside VS Code

1. Stop any running server. Double-click **Open in VS Code.cmd** or choose **File → Open Folder** and select the folder with package.json.
2. Press **F5** and select **PromptForge in VS Code**. The launch configuration watches for the local server URL. If needed open **Browser: Open Integrated Browser** from Ctrl+Shift+P and type the exact URL from the terminal. Look in **Debug Console** for setup codes. Use a regular browser for Google login.
3. For live changes, stop F5, open **Terminal → New Terminal**, then run the commands below. **Start Development.cmd** also installs missing packages and starts development.

```powershell
npm.cmd install
npm.cmd run dev
```

This starts the React watcher and Node API with one browser address. Open `src/Studio.jsx`, find “What will you create?” and save a small edit to check reloading. Without installed dependencies, development uses the included build. Use Ctrl+C before other startup commands. After changes run

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd start
```

For a clean reproducible dependency install use `npm.cmd ci` in a fresh copy. Live Server or opening index.html directly skips the API. If port 5173 is busy, stop your other server or change PORT via **Configure PromptForge.cmd** and update the Google redirect URI to match. Browser-only projects follow the exact origin.

## Sign in

- **Local** works with no external service. Choose a username and a passphrase with at least 15 characters. Save the recovery key privately. Sign in to an existing account before linking another method to preserve its projects.
- **Google** uses a separate OAuth web client. Add the exact redirect `http://127.0.0.1:5173/auth/google/callback`, register your test user and download the client JSON. In **Settings → Sign-in setup → Google** import the JSON or enter both client values. Use the terminal's **Sign-in setup code** and save. Choose **Link Google** for your existing account or **Continue with Google** to sign in.
- **Email** uses the optional existing Resend integration. It is paused by default, even if saved credentials exist. Keep it off unless you have confirmed free sending with no possible overage. If confirmed, use **Configure PromptForge.cmd** to set `PF_FREE_EMAIL_CONFIRMED=1`, restart, then **Settings → Sign-in setup → Email codes**. Save a sending key with the setup code and test your own Resend mailbox. Enter the eight digits in the same browser within ten minutes. The app caps deliveries at 20 attempts per rolling 24 hours. This extra gate supersedes the older screenshots in the included PDF.
- **Owner** access uses the separate **Private owner code**. Open **Settings → Owner dashboard** after signing in locally. Access is limited to this session for up to eight hours. Lock it when finished.

For detailed Google client and mailbox steps see [SETUP.txt](SETUP.txt). The earlier VS Code and Classic images in docs show the 2.5 color scheme and editor layout. The 3.0 images show the new owner, plan and workflow controls. The current controls are available in the running application.
