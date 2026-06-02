@echo off
cd /d "%~dp0"

echo Checking if port 5000 is in use...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5000') do (
    echo Killing process %%a on port 5000...
    taskkill /f /pid %%a
)

echo Starting Node.js Express server...
:: Open the default web browser at localhost:5000
start "" "http://localhost:5000"

:: Start the server
node server.js
pause
