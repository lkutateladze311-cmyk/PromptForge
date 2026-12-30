@echo off
setlocal
title PromptForge - Gemini setup
if not defined LOCALAPPDATA goto failed
set "PF_DIR=%LOCALAPPDATA%\PromptForge"
if not exist "%PF_DIR%" mkdir "%PF_DIR%"
if not exist "%PF_DIR%" goto failed
if not exist "%PF_DIR%\gemini.env" (
  >"%PF_DIR%\gemini.env" echo # Paste your Google AI Studio Free tier key after the equals sign. Keep this file private.
  >>"%PF_DIR%\gemini.env" echo GEMINI_API_KEY=
)
if not exist "%PF_DIR%\gemini.env" goto failed
echo 1. Open Google AI Studio and choose a Free tier project without billing.
echo    https://aistudio.google.com/apikey
echo 2. Copy the key privately into Notepad after GEMINI_API_KEY= and save.
echo 3. Close Notepad, then restart PromptForge and sign in.
echo    Keep the key private. Anyone signed in to this local app can share its quota.
echo    This file stores the key as plain text in your local Windows profile.
start "" "https://aistudio.google.com/apikey"
start "" /wait notepad.exe "%PF_DIR%\gemini.env"
echo Restart PromptForge. Sign in and open Settings then Owner dashboard.
echo Verify Free tier access there before using Gemini.
pause
exit /b 0
:failed
echo Could not open your local PromptForge settings. See SETUP.txt.
pause
exit /b 1
