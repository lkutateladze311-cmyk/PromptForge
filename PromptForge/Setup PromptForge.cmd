@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist "package.json" goto missing
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 goto missing
echo PromptForge 3.6.2 - Local, free-only testing
echo 1. Local drafts work without a key or npm install.
echo 2. For Gemini use a dedicated project with no billing attached.
echo 3. Sign in, open Settings, then Owner dashboard.
echo 4. Use the private owner code printed by the server.
echo 5. Check only confirmed free models and verify free access.
choice /m "Open optional Gemini key setup"
if errorlevel 2 goto start
call "Set up Gemini.cmd"
:start
call "Start PromptForge.cmd"
popd
exit /b
:missing
echo Extract the entire ZIP and install Node.js 24 or newer.
pause
popd
exit /b 1
