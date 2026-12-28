@echo off
title StatForge — Dev Server
cd /d "%~dp0"

echo Iniciando o StatForge em http://127.0.0.1:5173/ ...
echo Para encerrar o servidor, feche esta janela ou pressione Ctrl+C.
echo.

start "" cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:5173/"
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
