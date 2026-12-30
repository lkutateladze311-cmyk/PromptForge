# PromptForge 3.6.1

## Start on Windows

1. Press Ctrl+C in the old server window. Keep the previous folder and a backup of your profile. Right-click the new ZIP and choose **Extract All**.
2. Double-click **Start 3.6.1.cmd**. Node.js 24 or newer is required. Keep the server window open. No npm install is needed.
3. Visit http://127.0.0.1:5173 in a regular browser. Use your existing local account. Link new sign-in methods from Settings to keep that account's projects.
4. **Check Configuration.cmd** in the inner folder shows missing settings and the active key source without displaying secrets or sending requests.

The server prints two different codes. Use the **Private owner code** for the AI dashboard. Use the latest **Sign-in setup code** to save Google or email settings. Each save replaces that setup code. Keep them private.

## Check Gemini

1. Delete any exposed key from [Google AI Studio](https://aistudio.google.com/apikey). Use a replacement from a dedicated Free tier project without linked billing. Never share the key. Keep AI paused if you cannot verify this.
2. Check the key source. A server environment key or a nonempty GEMINI_API_KEY in your project's .env overrides the Windows profile key. Remove a stale value or replace it in the active source. For the Windows profile, run **Set up Gemini.cmd** and save the replacement after the equals sign in Notepad. Restart the server after changing the key.
3. Open **Settings → Owner dashboard → Gemini**. Select only models with verified free access on that project. Confirm the conditions and enable until restart or daily reset.
4. Start with **Test text** on Hydrogen or Helium. For a full check use **Test selected models**. The confirmation lists the maximum number of attempts. Each model gets its own sample using the correct operation. The tests use no customer credits. Five tests can use the entire local minute allowance. Wait for the next minute before generating.
5. Read each result. A successful call confirms access at that moment. A skipped model has not been tested. Invalid keys and shared quota failures stop the sequence. Temporary 503 responses and timeouts can use an attempt. No background retries run. Live is eligible only after a timely text-only reply. Decision 2 classifies and Embedding 2 powers search. They do not write scripts.
6. To verify a real script, use **Game → Write script → Roblox · Luau** and ask for one short Script that logs player joins. Review setup comments and test it in a separate Studio project.

## Connect Google

1. In [Google Auth Platform](https://console.cloud.google.com/auth/overview), configure Branding and Audience. If access is restricted, add the intended Google account as a test user. Create a **Web application** OAuth client.
2. In PromptForge open **Settings → Sign-in setup → Google**. Copy the displayed return address into **Authorized redirect URIs**. With the default port it is `http://127.0.0.1:5173/auth/google/callback`. Match the host, port and path exactly. Save and download the client JSON.
3. Import that JSON in PromptForge and enter the latest **Sign-in setup code**. Choose **Save Google setup**. If the client file lacks the secret, use the manual ID and full secret fields. A Gemini key cannot replace the OAuth client.
4. Use **Link Google** if already signed in, or **Continue with Google** for a separate login. Use the same verified address when linking email and Google. To test the connection, sign out and return with Google.

## Enable email codes

1. Use the existing [Resend integration](https://resend.com/api-keys) only if you have confirmed free sending without overages. Create a sending key. Keep delivery off if unsure.
2. Open **Settings → Sign-in setup → Email codes**. Choose your own Resend inbox for testing or an existing verified domain. Enter the sending key, confirm free delivery and enter the latest **Sign-in setup code**. Save. Delivery becomes available immediately. Previously saved but paused senders can be re-saved with this confirmation. An existing PF_FREE_EMAIL_CONFIRMED=1 server setting still works.
3. Use **Link email** from the existing local account or **Continue with email** from sign-in. In test mode use exactly the address registered with Resend. Enter the eight digits in the same browser within ten minutes. The local cap is 20 attempts per rolling 24 hours.
4. No automatic tests send email. Saving credentials does not validate external delivery. The server stores local setup in the private PromptForge profile, outside this ZIP.

## Verification

The automated tests and Chromium checks used synthetic credentials and provider responses. No live access, Google account login or inbox delivery was verified. This release retains the five plans, local SQLite data, disabled checkout, free-only AI controls and multi-file script workspace from 3.6.
