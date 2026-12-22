@echo off
rem firefox\build.cmd          the whole build
rem firefox\build.cmd faster   only the interface
set USE_MINTTY=0
set "VELM_SH=%~dp0build.sh"
set "VELM_SH=%VELM_SH:\=/%"
call C:\mozilla-build\start-shell.bat -here -c "bash '%VELM_SH%' %*"
if errorlevel 1 exit /b 1
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0languages.ps1"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0brand-exe.ps1"
