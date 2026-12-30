@echo off
setlocal
title PromptForge for Week 14
pushd "%~dp0" || exit /b 1
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
  echo Please install Node.js 24 or newer, then reopen this file.
  pause
  exit /b 1
)
if not exist "scripts\upgrade.cjs" (
  echo Right-click the ZIP, select Extract All, then open this file in the extracted folder.
  pause
  exit /b 1
)
node "scripts\upgrade.cjs" --start
pause
popd
endlocal
