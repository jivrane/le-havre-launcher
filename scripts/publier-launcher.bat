@echo off
rem Usage : publier-launcher.bat            (1.2.0 -> 1.2.1)
rem         publier-launcher.bat -Type minor (1.2.0 -> 1.3.0)
set "PATH=C:\Program Files\nodejs;C:\Users\elijo\AppData\Local\Programs\Git\cmd;%PATH%"
powershell -ExecutionPolicy Bypass -File "%~dp0publier-launcher.ps1" %*
pause
