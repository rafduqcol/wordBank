@echo off
echo ============================================
echo   WordBank - Instalacion Android
echo ============================================
echo.

echo [1/6] Instalando Capacitor Core...
call npm install @capacitor/core @capacitor/cli

echo.
echo [2/6] Instalando plataforma Android...
call npm install @capacitor/android

echo.
echo [3/6] Construyendo aplicacion web...
call npm run build

echo.
echo [4/6] Inicializando Capacitor...
if not exist capacitor.config.json (
    call npx cap init WordBank com.wordbank.app --web-dir=build
)

echo.
echo [5/6] Agregando plataforma Android...
if not exist android (
    call npx cap add android
)

echo.
echo [6/6] Sincronizando con Android...
call npx cap sync android

echo.
echo ============================================
echo   Instalacion completada!
echo ============================================
echo.
echo Proximos pasos:
echo   1. Instala Android Studio si no lo tienes
echo   2. Ejecuta: npm run open:android
echo   3. En Android Studio, haz clic en Run
echo.
echo Mas informacion en: setup-mobile.md
echo.
pause
