@echo off
rem Double-click to deploy on Windows.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\deploy.ps1"
echo.
pause
