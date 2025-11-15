@echo off
echo Building WordBank Desktop Application...
echo.

echo Step 1: Building React application...
call npm run build
if errorlevel 1 (
    echo Error: Failed to build React application
    pause
    exit /b 1
)

echo.
echo Step 2: Building Electron application...
call npm run electron-pack
if errorlevel 1 (
    echo Error: Failed to build Electron application
    pause
    exit /b 1
)

echo.
echo ✓ Build completed successfully!
echo ✓ You can find the installer in the 'dist' folder
echo.
pause