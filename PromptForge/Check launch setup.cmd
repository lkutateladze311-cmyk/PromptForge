@echo off
setlocal
pushd "%~dp0" || exit /b 1
node --env-file-if-exists=.env scripts\preflight.cjs
pause
popd
endlocal
SS