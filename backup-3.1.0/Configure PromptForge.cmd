@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist ".env" copy /-Y ".env.example" ".env" >nul
if not exist ".env" (
  echo Extract the entire ZIP before opening this file.
  pause
  exit /b 1
)
start "" notepad.exe "%CD%\.env"
popd
endlocal
