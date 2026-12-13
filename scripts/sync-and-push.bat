@echo off
rem Publie le modpack joueur + staff. Usage : sync-and-push.bat "message de commit"
set "PATH=C:\Program Files\nodejs;C:\Users\elijo\AppData\Local\Programs\Git\cmd;%PATH%"
node "%~dp0sync-and-push.mjs" %*
pause
