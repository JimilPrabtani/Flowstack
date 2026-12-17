@echo off
REM Double-click this file to stop the local website (your data is kept).
REM For a full data wipe use: powershell -File scripts\stop-local.ps1 -Reset
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "scripts\stop-local.ps1" %*
echo.
echo Press any key to close this window...
pause >nul
