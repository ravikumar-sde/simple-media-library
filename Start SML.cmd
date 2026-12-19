@echo off
cd /d "%~dp0"
if not exist node_modules call npm ci
if errorlevel 1 goto fail
call npm run build
if errorlevel 1 goto fail
call npm start -- --open
if not errorlevel 1 exit /b
:fail
pause
