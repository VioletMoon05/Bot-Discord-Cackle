@echo off
title Tat Bot Discord
echo ==============================================
echo   DANG TAT TAT CA CAC TIEN TRINH BOT...
echo ==============================================
taskkill /F /IM node.exe >nul 2>&1
if exist .bot.lock del /f /q .bot.lock >nul 2>&1
echo [OK] Da tat bot hoan toan va don dep lock!
echo Ban co the chay lai bang file chay-bot.bat
pause
