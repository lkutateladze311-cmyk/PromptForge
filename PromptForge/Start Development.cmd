@echo off
setlocal
pushd "%~dp0" || exit /b 1
if not exist "package.json" goto failed
if exist "node_modules\vite\package.json" goto dev
call npm.cmd install --no-audit --no-fund
if errorlevel 1 goto failed
:dev
call npm.cmd run dev
if errorlevel 1 goto failed
popd
exit /b
:failed
echo Check Node.js 24+, the extracted package.json, and your connection.
echo Start PromptForge.cmd can open the included build without npm install.
pause
popd
exit /b 1
