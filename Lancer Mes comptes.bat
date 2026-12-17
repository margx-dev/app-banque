@echo off
cd /d "%~dp0"
echo Mes comptes est ouvert dans le navigateur.
echo Laissez cette fenetre ouverte pendant que vous l utilisez.
call npm run dev -- --open --port 5173 --strictPort
pause
