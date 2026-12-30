@echo off
setlocal
title PromptForge - Keep this window open
pushd "%~dp0" || goto missing
if not exist "server.cjs" goto missing
if not exist "package.json" goto missing
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 goto neednode
set "PF_OPEN_DASHBOARD=1"
if exist ".env" (
  node --env-file=.env server.cjs
) else (
  node server.cjs
)
if errorlevel 1 pause
popd
exit /b
:missing
echo Please use Extract All on the ZIP. Open Start PromptForge inside the extracted folder.
pause
exit /b 1
:neednode
echo Install Node.js 24 or later from https://nodejs.org and then reopen this file.
pause
exit /b 1
