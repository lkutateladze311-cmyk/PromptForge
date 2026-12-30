@echo off
setlocal
pushd "%~dp0" || exit /b 1
node --env-file-if-exists=.env scripts\migrate.cjs
pause
popd
endlocal
