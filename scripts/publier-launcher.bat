@echo off
rem Usage : publier-launcher.bat         (1.2.0 -> 1.2.1)
rem         publier-launcher.bat minor   (1.2.0 -> 1.3.0)
rem         publier-launcher.bat 1.2.0   (version exacte)
set "PATH=C:\Program Files\nodejs;C:\Users\elijo\AppData\Local\Programs\Git\cmd;%PATH%"
node "%~dp0publier-launcher.mjs" %*
pause
