@echo off
setlocal
title PromptForge - Test Gemini
if not exist "%~dp0PromptForge\scripts\test-gemini.cjs" goto missing
where node.exe >nul 2>nul
if errorlevel 1 goto node
node.exe "%~dp0PromptForge\scripts\test-gemini.cjs" "%~1"
goto done
:missing
echo Extract All first. Keep this launcher beside the PromptForge folder.
goto done
:node
echo Install Node.js 24 or newer first.
:done
pause
endlocal
