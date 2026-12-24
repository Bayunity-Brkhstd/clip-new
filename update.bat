@echo off
setlocal enabledelayedexpansion
title Cheat Clip PRO Updater

:: Change directory safely to current folder (handles spaces in path)
cd /d "%~dp0"

set "REPO_URL=https://github.com/Bayunity-Brkhstd/clip-new.git"
set "BRANCH=main"

echo ===================================================
echo   Updating Cheat Clip PRO from GitHub (%BRANCH%)
echo ===================================================

:: Ensure standard Node.js installation paths are in PATH if missing
where npm >nul 2>&1
if %errorlevel% neq 0 (
    if exist "%ProgramFiles%\nodejs" (
        set "PATH=%ProgramFiles%\nodejs;!PATH!"
    ) else if exist "%ProgramFiles(x86)%\nodejs" (
        set "PATH=%ProgramFiles(x86)%\nodejs;!PATH!"
    ) else if exist "%LOCALAPPDATA%\Programs\nodejs" (
        set "PATH=%LOCALAPPDATA%\Programs\nodejs;!PATH!"
    )
)

:: Setup local Python venv PATH if available
if exist "%~dp0venv\Scripts" (
    set "PATH=%~dp0venv\Scripts;!PATH!"
) else if exist "%~dp0.venv\Scripts" (
    set "PATH=%~dp0.venv\Scripts;!PATH!"
)

:: 1. Pull latest code from public GitHub repo
echo.
echo [1/3] Checking updates from GitHub...
where git >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Git tidak ditemukan di PATH!
    echo Silakan install Git dari https://git-scm.com/downloads
    pause
    exit /b 1
)

if not exist "%~dp0.git" (
    echo [WARNING] Folder ini belum terhubung ke Git ^(kemungkinan hasil download ZIP^).
    echo Untuk bisa auto-update dengan update.bat, clone repo dengan perintah:
    echo   git clone %REPO_URL%
    pause
    exit /b 1
)

git fetch origin %BRANCH%
if %errorlevel% neq 0 (
    echo [ERROR] Gagal terhubung ke GitHub. Periksa koneksi internet Anda.
    pause
    exit /b 1
)

git pull --ff-only origin %BRANCH%
if %errorlevel% neq 0 (
    echo [WARNING] Ada perubahan lokal yang bertabrakan dengan GitHub.
    echo Jalankan "git status" untuk memeriksa, atau backup perubahan lokal Anda.
    pause
    exit /b 1
)

:: 2. Update Node dependencies
echo.
echo [2/3] Checking Node modules...
where npm >nul 2>&1
if %errorlevel% equ 0 (
    call npm install
) else (
    echo [!] npm tidak ditemukan, lewati npm install.
)

:: 3. Update Python dependencies
echo.
echo [3/3] Checking Python dependencies...
if exist "%~dp0venv\Scripts\python.exe" (
    "%~dp0venv\Scripts\python.exe" -m pip install -r "%~dp0backend\requirements.txt"
) else if exist "%~dp0.venv\Scripts\python.exe" (
    "%~dp0.venv\Scripts\python.exe" -m pip install -r "%~dp0backend\requirements.txt"
) else (
    python -m pip install -r "%~dp0backend\requirements.txt"
)

echo.
echo ===================================================
echo   Update selesai! Jalankan start.bat untuk memulai.
echo ===================================================
pause
