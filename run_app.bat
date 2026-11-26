@echo off
title Sovereign Aero - Private Jet Brokerage Platform
echo ===================================================
echo Starting Sovereign Aero Platform...
echo ===================================================

echo [1/2] Starting FastAPI Backend on http://127.0.0.1:8000 ...
start "Sovereign Backend (FastAPI)" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --port 8000 --reload"

timeout /t 2 >nul

echo [2/2] Starting React Vite Frontend on http://127.0.0.1:5173 ...
start "Sovereign Frontend (Vite)" cmd /k "cd /d %~dp0frontend && npm.cmd run dev -- --port 5173 --host 127.0.0.1"

timeout /t 2 >nul
echo.
echo ===================================================
echo Both servers are starting up!
echo Opening browser to http://127.0.0.1:5173 ...
echo ===================================================
start http://127.0.0.1:5173

pause
