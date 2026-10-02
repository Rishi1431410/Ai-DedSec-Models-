@echo off
setlocal
title DEDSEC AI WORKSPACE - CONTROL PANEL
cd /d "%~dp0"

echo ===============================================================================
echo        ______  _______ ______   ______ _______ _______     _______ _____ 
echo       (______)(_______)(____  \ / _____)(_______)(_______)   (_______)(_____)
echo        _     _ _____    ____)  )( (____  _____   _        ___ _     _   _  
echo       ^| ^|   ^| ^|  ___)  ^|  __  ^|  \____ \^|  ___) ^| ^|      / _ ^| ^|   ^| ^| ^| ^| 
echo       ^| ^|__/ /^| ^|_____ ^| ^|__)  ) _____) ) ^|_____^| ^|_____^| (_^| ^| ^|___^| ^|_^| ^|_
echo       ^|_____/ ^|_______^)^|______/ (______/(_______)\______)\___^|_^|\_____/(___)
echo.
echo                 [ DEDSEC AI WORKSPACE - SYSTEM CONTROL PANEL ]
echo                      Local-First Intelligence Workstation
echo ===============================================================================
echo.
echo   Launching DEDSEC AI Visual Control Panel...
echo.

:: Verify powershell exists
where powershell >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo   [ERROR] PowerShell is required to run the Control Panel but was not found.
    echo.
    pause
    exit /b 1
)

:: Launch GUI directly
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\dedsec_launcher.ps1"

:: If the script terminates or encounters any error, hold the window open
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo   [!] The control panel exited with code %ERRORLEVEL%.
    echo.
    pause
)
