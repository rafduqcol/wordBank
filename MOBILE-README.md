# 📱 WordBank - Versión Móvil Android

## ✨ Lo que he hecho para crear la versión Android:

### 1. **Configuración de Capacitor** ⚙️
   - ✅ Agregado `capacitor.config.json` con configuración para Android
   - ✅ Scripts NPM para build, sync y deploy móvil
   - ✅ Configuración de Android scheme (https)

### 2. **Optimizaciones Móviles** 📲
   - ✅ **Viewport mejorado**: `viewport-fit=cover` para pantallas con notch
   - ✅ **Meta tags móviles**: PWA-ready, instalable en Android
   - ✅ **Estilos responsive**: Nuevo archivo `mobile.css` con:
     - Touch-friendly buttons (mínimo 44x44px)
     - Prevención de zoom en inputs (font-size 16px)
     - Safe area insets para notch/punch-hole
     - Media queries optimizadas
     - Landscape mode support

### 3. **Scripts de Instalación** 🚀
   - ✅ `install-mobile.bat` - Para Windows (doble clic)
   - ✅ `install-mobile.ps1` - PowerShell avanzado
   - ✅ Scripts automáticos que:
     - Instalan dependencias
     - Construyen la app
     - Configuran Android
     - Sincronizan archivos

### 4. **Manifest PWA** 📄
   - ✅ Actualizado `manifest.json`:
     - Nombre: "WordBank"
     - Colores del tema (#343b56)
     - Iconos optimizados
     - Orientación portrait
     - Display standalone

### 5. **Package.json Scripts** 📦
   Agregados nuevos comandos:
   ```bash
   npm run build:mobile    # Construir y sincronizar
   npm run sync:android    # Solo sincronizar
   npm run open:android    # Abrir Android Studio
   npm run android         # Todo en uno
   ```

### 6. **Documentación** 📚
   - ✅ `setup-mobile.md` - Guía completa paso a paso
   - ✅ Requisitos de Android Studio
   - ✅ Instrucciones de compilación
   - ✅ Troubleshooting

## 🎯 Características Móviles:

### ✅ **Funcionalidades que funcionan en Android:**
- 💾 **IndexedDB**: Almacenamiento local persistente
- 🔊 **Speech Synthesis**: Audio de palabras
- 📱 **Touch gestures**: Optimizado para táctil
- 🎨 **Responsive UI**: Se adapta a cualquier pantalla
- 🔄 **Offline-ready**: Funciona sin internet
- ⚡ **Performance**: Rápido y fluido

### 🎨 **UI Optimizada:**
- Botones grandes (mínimo 44x44px)
- Inputs con font-size 16px (no zoom iOS)
- Espaciado seguro para notch
- Scroll suave y táctil
- Orientación portrait prioritaria

## 📋 Cómo Instalar:

### **Opción 1: Script Automático (Recomendado)**
1. Doble clic en `install-mobile.bat`
2. Espera a que termine
3. Ejecuta: `npm run open:android`

### **Opción 2: Manual**
```bash
# 1. Instalar dependencias
npm install @capacitor/core @capacitor/cli @capacitor/android

# 2. Construir
npm run build

# 3. Inicializar (solo primera vez)
npx cap init WordBank com.wordbank.app --web-dir=build

# 4. Agregar Android (solo primera vez)
npx cap add android

# 5. Sincronizar
npx cap sync android

# 6. Abrir en Android Studio
npm run open:android
```

## 📱 Compilar APK:

### En Android Studio:
1. `Build > Build Bundle(s) / APK(s) > Build APK(s)`
2. APK en: `android/app/build/outputs/apk/debug/app-debug.apk`

### APK Firmado (Producción):
1. `Build > Generate Signed Bundle / APK`
2. Crear/usar keystore
3. APK en: `android/app/release/`

## 🔄 Actualizar App:

Después de cambios en el código:
```bash
npm run build
npx cap sync android
```

## 📊 Estructura de Archivos Móviles:

```
wordbank/
├── android/                    # Proyecto Android nativo
├── capacitor.config.json       # Config Capacitor
├── install-mobile.bat          # Instalador Windows
├── install-mobile.ps1          # Instalador PowerShell
├── setup-mobile.md            # Guía detallada
├── public/
│   ├── manifest.json          # PWA manifest
│   └── index.html             # Meta tags móviles
└── src/
    └── styles/
        └── mobile.css          # Estilos responsive
```

## 🎉 ¡Listo para Android!

Tu app WordBank ahora está lista para:
- ✅ Instalarse en cualquier Android
- ✅ Funcionar offline
- ✅ Usar almacenamiento local
- ✅ Audio de pronunciación
- ✅ UI optimizada para táctil

## 🆘 Problemas Comunes:

### "Android SDK not found"
```bash
# PowerShell (Admin)
[System.Environment]::SetEnvironmentVariable("ANDROID_HOME", "C:\Users\TU_USUARIO\AppData\Local\Android\Sdk", "User")
```

### App no se actualiza
```bash
npm run build
npx cap sync android
# En Android Studio: Build > Clean Project
```

## 📞 Soporte:

Ver `setup-mobile.md` para guía completa con:
- Requisitos previos
- Variables de entorno
- Testing en dispositivo real
- Troubleshooting detallado
