@echo off
REM Double-click this file to start the Flowstack Store website on your PC.
REM It calls scripts\start-local.ps1 which checks Docker, builds if needed,
REM starts everything with Docker Compose, and opens your browser.
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\start-local.ps1" -OpenBrowser %*
echo.
echo Press any key to close this window...
pause >nul
