@echo off
setlocal
set "PYTHONUTF8=1"
set "TV_PYTHON=%~dp0..\Laptop\runtime\python.exe"
if exist "%TV_PYTHON%" (
    "%TV_PYTHON%" "%~dp0xiaomi_tv.py" %*
) else (
    py -3 "%~dp0xiaomi_tv.py" %*
)
exit /b %errorlevel%
