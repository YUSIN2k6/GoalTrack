@echo off
chcp 65001 >nul
title Tao Shortcut Goaltrack ra Desktop

set "APP_DIR=%~dp0dist\Goaltrack-win32-x64"
set "EXE_PATH=%APP_DIR%\Goaltrack.exe"
set "ICO_PATH=%~dp0renderer\assets\icon_Goaltrack.ico"

if not exist "%EXE_PATH%" (
    echo [LOI] Khong tim thay file: "%EXE_PATH%"
    echo Vui long chay lenh "npm run build:exe" truoc.
    pause
    exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
    "$desktop = [Environment]::GetFolderPath('Desktop');" ^
    "$shortcutPath = Join-Path $desktop 'Goaltrack.lnk';" ^
    "$ws = New-Object -ComObject WScript.Shell;" ^
    "$sc = $ws.CreateShortcut($shortcutPath);" ^
    "$sc.TargetPath = '%EXE_PATH%';" ^
    "$sc.WorkingDirectory = '%APP_DIR%';" ^
    "$sc.IconLocation = '%ICO_PATH%,0';" ^
    "$sc.Description = 'Goaltrack - Ban Do Hanh Trinh Chinh Phuc Muc Tieu';" ^
    "$sc.Save();" ^
    "Write-Host ('[THANH CONG] Da tao shortcut Goaltrack tai: ' + $shortcutPath)"

echo.
echo Ban co the mo ung dung Goaltrack ngay tu man hinh Desktop!
pause
