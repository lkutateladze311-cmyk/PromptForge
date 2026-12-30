# Private installation and recovery

- Run only one local server under your Windows account. Keep the listener on loopback and leave `PUBLIC_ORIGIN` empty. Anyone able to read the terminal can see setup and owner codes. Do not share it or expose it through a tunnel.
- Keep the Windows profile, any private .env, downloaded client JSON and backups out of shared folders, repositories, screenshots and synchronized source directories. Use the profile key wizard when your source is on OneDrive. Saved provider secrets are plain text. Restrict access at the operating system level.
- Local passphrases use scrypt verification. Keep the recovery key separately. After a suspected leak, pause AI, revoke the affected key with its provider, remove the saved copy, restart, rotate credentials and use **Sign out everywhere**. Restarting also invalidates owner access.
- Google, email and local login are different identities. Link a verified method while signed into the intended workspace. Avoid creating duplicate accounts. The wizard uses a separate setup code and overrides the corresponding provider environment values. Email delivery also requires the free-sending gate in the Windows guide.
- Guest drafts and preferences use browser storage on the exact local origin. Sign-out does not clear browser-local content. Use separate browser profiles on shared devices.
- Signed-in projects, history, team items, usage, sessions, audit data and cached results are local SQLite data. Treat the database and backups as sensitive. Use the no-history option for temporary improvements. Explicitly saved projects, usage records, team shares and prior backups are separate. Never submit secrets to a provider. Search may send the query and up to four recent project texts if requested.
- AI outputs and imports are untrusted text. Inspect a prompt and any instructions it produces before reusing it in another tool. Never execute code just because a model proposed it.

## Backup and restore

1. Stop PromptForge. Copy the entire `%LOCALAPPDATA%\PromptForge` folder to a protected location. On Linux and macOS the folder is `~/.config/PromptForge`. Also save the matching source version and any private server settings separately. Export browser-only projects manually.
2. On first migration of an older SQLite database the server makes a private `before-v3-<timestamp>.sqlite` snapshot. Ensure sufficient disk space. After starting, sign in with the original account and verify projects, entitlements and prior usage.
3. For rollback stop every copy, preserve the current profile separately and restore the full saved profile with the matching older code. If using the automatic snapshot instead, move the current accounts.sqlite and its -wal and -shm files aside together, then copy the chosen snapshot to `accounts.sqlite`. Do not mix WAL files from another database.
4. Verify ownership, projects and quota records before resuming. Restoring an old snapshot discards later changes and can roll back local usage counters. Keep Gemini paused until actual remaining capacity is known. Never use a restore to bypass a provider limit.
