@echo off
setlocal
title BRKH Studio Clip (Frontend Lokal -> Backend InstaBox)

cd /d "%~dp0"

set "BACKEND_URL=https://8000-agrnecstz74mafe7cacjpatxqm.instabox.tech"

echo =========================================================
echo   BRKH Studio Clip - Mode Hybrid (Local + InstaBox)
echo   Backend : %BACKEND_URL%
echo   Frontend: http://localhost:27888
echo   Data    : LocalStorage Browser PC Anda
echo =========================================================
echo.

start "" "http://localhost:27888"
npx vite

pause
