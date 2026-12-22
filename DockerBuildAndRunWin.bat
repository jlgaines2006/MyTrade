@echo off
setlocal

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

echo ==============================================================
echo Building and Starting MyTrade with Docker Compose (Windows)
echo ==============================================================

docker info >nul 2>&1
if errorlevel 1 (
    echo Docker does not appear to be running. Please start Docker Desktop and try again.
    exit /b 1
)

pushd "%ROOT_DIR%"
docker compose up --build -d
if errorlevel 1 (
    popd
    echo Docker Compose failed with exit code %ERRORLEVEL%.
    exit /b %ERRORLEVEL%
)
popd

echo Waiting for services to become ready...
timeout /t 4 /nobreak >nul
start "" "http://localhost:5173"

echo.
echo MyTrade is running in Docker:
echo   Frontend:             http://localhost:5173
echo   Price Update Service: http://localhost:9080
echo   Trader Service:       http://localhost:9081
echo   User Service:         http://localhost:9082
echo   MongoDB:              mongodb://localhost:27017/MyTrades
echo.
echo To view logs:  docker compose logs -f
echo To stop:       docker compose down
exit /b 0
