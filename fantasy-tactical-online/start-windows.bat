@echo off
cd /d "%~dp0"
node --version >nul 2>&1
if errorlevel 1 (
  echo Chua cai Node.js. Hay cai Node.js 18+ tu https://nodejs.org/ roi chay lai.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Dang cai thu vien lan dau...
  npm install
  if errorlevel 1 (
    echo Cai thu vien that bai. Kiem tra ket noi mang va thu lai.
    pause
    exit /b 1
  )
)
echo Dang khoi dong Fantasy Tactical Card Battle...
npm start
pause
