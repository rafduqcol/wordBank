# Script de instalación para Android
# Ejecutar en PowerShell

Write-Host "🚀 Instalando dependencias de Capacitor..." -ForegroundColor Cyan

# Instalar Capacitor Core y CLI
npm install @capacitor/core @capacitor/cli

# Instalar plataforma Android
npm install @capacitor/android

Write-Host ""
Write-Host "✅ Dependencias instaladas correctamente" -ForegroundColor Green
Write-Host ""
Write-Host "📱 Inicializando Capacitor..." -ForegroundColor Cyan

# Inicializar Capacitor (solo si no existe capacitor.config.json)
if (!(Test-Path "capacitor.config.json")) {
    npx cap init WordBank com.wordbank.app --web-dir=build
}

Write-Host ""
Write-Host "🔨 Construyendo aplicación web..." -ForegroundColor Cyan

# Build de React
npm run build

Write-Host ""
Write-Host "📲 Agregando plataforma Android..." -ForegroundColor Cyan

# Agregar Android (solo si no existe la carpeta android)
if (!(Test-Path "android")) {
    npx cap add android
}

Write-Host ""
Write-Host "🔄 Sincronizando con Android..." -ForegroundColor Cyan

# Sincronizar
npx cap sync android

Write-Host ""
Write-Host "✨ ¡Instalación completada!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Próximos pasos:" -ForegroundColor Yellow
Write-Host "  1. Asegúrate de tener Android Studio instalado"
Write-Host "  2. Ejecuta: npm run open:android"
Write-Host "  3. En Android Studio, haz clic en 'Run' para instalar en tu dispositivo"
Write-Host ""
Write-Host "📖 Más información en: setup-mobile.md" -ForegroundColor Cyan
