@echo off
setlocal

set "ROOT_DIR=%~dp0"
if "%ROOT_DIR:~-1%"=="\" set "ROOT_DIR=%ROOT_DIR:~0,-1%"

where node >nul 2>&1
if errorlevel 1 (
    echo Node.js is required to run unit tests. Please install Node.js v20+ and try again.
    exit /b 1
)

echo ==============================================================
echo Running MyTrade Unit Tests (Windows)
echo ==============================================================

pushd "%ROOT_DIR%"
node backend\test\unit\run-tests.mjs
set "TEST_EXIT=%ERRORLEVEL%"
popd

exit /b %TEST_EXIT%
