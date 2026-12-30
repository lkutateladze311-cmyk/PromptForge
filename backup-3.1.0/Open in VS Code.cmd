@echo off
setlocal
pushd "%~dp0" || goto missing
if not exist "src\Studio.jsx" goto missing
if not exist ".vscode\launch.json" goto missing
if exist "%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" (
  start "" "%LOCALAPPDATA%\Programs\Microsoft VS Code\Code.exe" --new-window "%CD%" --goto "%CD%\src\Studio.jsx:344"
  goto finish
)
if exist "%ProgramFiles%\Microsoft VS Code\Code.exe" (
  start "" "%ProgramFiles%\Microsoft VS Code\Code.exe" --new-window "%CD%" --goto "%CD%\src\Studio.jsx:344"
  goto finish
)
where.exe code.cmd >nul 2>&1
if errorlevel 1 goto manual
call code.cmd --new-window . --goto "src\Studio.jsx:344"
if errorlevel 1 goto manual
:finish
popd
exit /b 0
:manual
echo Open Visual Studio Code and choose File - Open Folder.
echo Choose this folder and press F5 to preview PromptForge.
echo "%CD%"
echo Install VS Code if needed from https://code.visualstudio.com/
pause
popd
exit /b 1
:missing
echo Extract the full ZIP first, then run Open in VS Code inside PromptForge.
pause
exit /b 1
