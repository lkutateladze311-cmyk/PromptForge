@echo off
setlocal
if not exist "%~dp0PromptForge\Start PromptForge.cmd" goto missing
call "%~dp0PromptForge\Start PromptForge.cmd"
exit /b
:missing
echo Extract All first and keep the PromptForge folder beside this launcher.
pause
