@echo off
cd /d "%~dp0"
title Hava Piyanosu
set PY=
where py >nul 2>nul && set PY=py
if not defined PY (
  python --version >nul 2>nul && set PY=python
)
if not defined PY (
  echo.
  echo  Python bulunamadi.
  echo  Yonergedeki 1. adimi yapin: https://www.python.org/downloads/
  echo  Kurulumda "Add python.exe to PATH" kutusunu isaretlemeyi unutmayin.
  echo.
  pause
  exit /b
)
echo.
echo  Hava Piyanosu calisiyor.
echo  Bu pencereyi KAPATMAYIN. Uygulamayi kapatmak icin bu pencereyi kapatin.
echo.
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://localhost:8083/'"
%PY% sunucu.py
echo.
echo  Sunucu durdu. Hata mesaji yukarida.
pause
