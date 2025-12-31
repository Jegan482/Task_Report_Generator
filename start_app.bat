@echo off
echo ===============================
echo   Starting REPORT Application
echo ===============================

echo Starting Backend...
start main.exe

timeout /t 3 >nul

echo Opening Application...
start http://127.0.0.1:8001

exit
