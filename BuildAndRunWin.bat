@echo off
setlocal enabledelayedexpansion

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

echo ==============================================================
echo Building MyTrade Services and Frontend (Windows)
echo ==============================================================

echo [1/4] Building user-service...
pushd "%ROOT_DIR%\backend\user-service"
if not exist "node_modules" call npm install || goto :error
call npm run build-win-user-service || goto :error
popd

echo [2/4] Building price-update-service...
pushd "%ROOT_DIR%\backend\price-update-service"
if not exist "node_modules" call npm install || goto :error
call npm run build-win-price-update || goto :error
popd

echo [3/4] Building trader-service...
pushd "%ROOT_DIR%\backend\trader-service"
if not exist "node_modules" call npm install || goto :error
call npm run build-win-trader-service || goto :error
popd

echo [4/4] Building frontend...
pushd "%ROOT_DIR%\frontend"
if not exist "node_modules" call npm install || goto :error
call npm run build || goto :error
popd

echo ==============================================================
echo Starting MyTrade Services and Frontend
echo ==============================================================

start "MyTrade - User Service (8082)" cmd /k "cd /d "%ROOT_DIR%\backend\user-service" && npm run start-win-user-service"
start "MyTrade - Price Update Service (8080)" cmd /k "cd /d "%ROOT_DIR%\backend\price-update-service" && npm run start-win-price-update"
timeout /t 2 /nobreak >nul
start "MyTrade - Trader Service (8081)" cmd /k "cd /d "%ROOT_DIR%\backend\trader-service" && npm run start-win-trader-service"
start "MyTrade - Frontend (5173)" cmd /k "cd /d "%ROOT_DIR%\frontend" && npm run dev"

echo Waiting for frontend server to initialize...
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"

echo All services started.
exit /b 0

:error
popd 2>nul
echo Build failed with exit code %ERRORLEVEL%.
exit /b %ERRORLEVEL%
