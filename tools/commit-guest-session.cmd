@echo off
setlocal
rem Swap in the staged guest-session patch.
rem   1. node tools\patch-guest-session.mjs apply     (stage it; DSH may be running)
rem   2. quit DSH Desktop completely
rem   3. run this file
rem The DSH archive is auto-detected (set DSH_APP_ASAR or pass --archive to override).
set "HERE=%~dp0"
set "TOOL=%HERE%patch-guest-session.mjs"

set "NODE="
where node >nul 2>nul && for /f "delims=" %%N in ('where node') do if not defined NODE set "NODE=%%N"
if not defined NODE for /d %%D in ("%USERPROFILE%\.dsh\dsh-runtimes\*") do if exist "%%~fD\dependencies\node\bin\node.exe" set "NODE=%%~fD\dependencies\node\bin\node.exe"
if not defined NODE (
  echo.
  echo Node.js not found. Install it, or open a shell where "node" resolves.
  echo.
  pause
  exit /b 1
)

if not exist "%TOOL%" (
  echo.
  echo Missing %TOOL%
  echo.
  pause
  exit /b 1
)

tasklist /fi "imagename eq DeepSeek Harness.exe" 2>nul | find /i "DeepSeek Harness.exe" >nul
if not errorlevel 1 (
  echo.
  echo DSH Desktop is still running. Quit it completely first, then run this file again.
  echo.
  pause
  exit /b 1
)

"%NODE%" "%TOOL%" apply --commit
if errorlevel 1 (
  echo.
  echo Commit failed. If nothing was staged yet, run "node tools\patch-guest-session.mjs apply" first;
  echo the original archive stays in app.asar.orig.
)
echo.
pause
