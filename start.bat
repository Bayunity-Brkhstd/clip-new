@echo off
setlocal enabledelayedexpansion
title Cheat Clip PRO (Merged - Native Windows Runner)

:: Change directory safely to current folder (handles spaces in path)
cd /d "%~dp0"

echo ===================================================
echo   Cheat Clip PRO - Native Windows Launcher
echo   (No Electron Build Required)
echo ===================================================

:: Ensure standard Node.js installation paths are in PATH if missing
where node >nul 2>&1
if %errorlevel% neq 0 (
    if exist "%ProgramFiles%\nodejs" (
        set "PATH=%ProgramFiles%\nodejs;!PATH!"
    ) else if exist "%ProgramFiles(x86)%\nodejs" (
        set "PATH=%ProgramFiles(x86)%\nodejs;!PATH!"
    ) else if exist "%LOCALAPPDATA%\Programs\nodejs" (
        set "PATH=%LOCALAPPDATA%\Programs\nodejs;!PATH!"
    )
)

:: If local venv exists, prepend its Scripts directory to PATH
if exist "%~dp0venv\Scripts" (
    set "PATH=%~dp0venv\Scripts;!PATH!"
    echo [INFO] Using local Python virtual environment: venv
) else if exist "%~dp0.venv\Scripts" (
    set "PATH=%~dp0.venv\Scripts;!PATH!"
    echo [INFO] Using local Python virtual environment: .venv
)

:: Verify Node.js
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Node.js is not found in your system PATH!
    echo Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
)

:: Verify node_modules exists, install if missing
if not exist "%~dp0node_modules" (
    echo [INFO] node_modules not found. Installing dependencies...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] npm install failed!
        pause
        exit /b 1
    )
)

:: Set default ports (matches vite.config.ts and scripts/dev.js)
if not defined FRONTEND_PORT set "FRONTEND_PORT=27888"
if not defined BACKEND_PORT set "BACKEND_PORT=27889"

echo [INFO] Opening browser at http://localhost:%FRONTEND_PORT% in 3 seconds...
start "" cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:%FRONTEND_PORT%"

:: Run Backend (FastAPI) + Frontend (Vite) natively without Electron
if exist "%~dp0scripts\dev.js" (
    node "%~dp0scripts\dev.js"
) else (
    call npm run dev
)

if %errorlevel% neq 0 (
    echo.
    echo [WARNING] Application stopped with error code %errorlevel%.
    echo If you encounter module errors, run update.bat to refresh dependencies.
    pause
)
