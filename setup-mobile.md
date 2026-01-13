# 📱 Guía de Configuración Móvil Android - WordBank

## 🚀 Instalación de Capacitor

### 1. Instalar dependencias de Capacitor
```bash
npm install @capacitor/core @capacitor/cli
npm install @capacitor/android
```

### 2. Inicializar Capacitor
```bash
npx cap init WordBank com.wordbank.app --web-dir=build
```

### 3. Agregar plataforma Android
```bash
npx cap add android
```

### 4. Construir la aplicación web
```bash
npm run build
```

### 5. Sincronizar con Android
```bash
npx cap sync android
```

### 6. Abrir en Android Studio
```bash
npx cap open android
```

## 📋 Requisitos Previos

### Instalar Android Studio
1. Descarga Android Studio desde: https://developer.android.com/studio
2. Instala Android Studio
3. Abre Android Studio y ve a: Tools > SDK Manager
4. Instala:
   - Android SDK Platform (API 33 o superior)
   - Android SDK Build-Tools
   - Android SDK Platform-Tools
   - Android SDK Tools

### Configurar variables de entorno
```bash
# Windows (PowerShell - Ejecutar como administrador)
[System.Environment]::SetEnvironmentVariable("ANDROID_HOME", "C:\Users\TU_USUARIO\AppData\Local\Android\Sdk", "User")
[System.Environment]::SetEnvironmentVariable("Path", $env:Path + ";$env:ANDROID_HOME\platform-tools;$env:ANDROID_HOME\tools", "User")
```

## 🔧 Scripts NPM Agregados

- `npm run build:mobile` - Construir para móvil
- `npm run sync:android` - Sincronizar con Android
- `npm run open:android` - Abrir Android Studio
- `npm run android` - Construir, sincronizar y abrir (todo en uno)

## 📱 Compilar APK

### Desde Android Studio:
1. Abre el proyecto: `npx cap open android`
2. Build > Build Bundle(s) / APK(s) > Build APK(s)
3. El APK estará en: `android/app/build/outputs/apk/debug/app-debug.apk`

### APK de Producción (firmado):
1. Build > Generate Signed Bundle / APK
2. Sigue el asistente para crear/usar keystore
3. El APK firmado estará en: `android/app/release/`

## 🎯 Testing en Dispositivo Real

### Habilitar modo desarrollador en Android:
1. Ajustes > Acerca del teléfono
2. Toca 7 veces en "Número de compilación"
3. Vuelve a Ajustes > Opciones de desarrollador
4. Activa "Depuración USB"

### Conectar dispositivo:
1. Conecta el teléfono por USB
2. Acepta la autorización en el teléfono
3. En Android Studio: Run > Run 'app'

## 🔄 Actualizar la aplicación

Cada vez que hagas cambios en el código React:
```bash
npm run build
npx cap sync android
```

## 🐛 Troubleshooting

### Error "Android SDK not found"
- Verifica que ANDROID_HOME esté configurado correctamente
- Reinicia la terminal/PowerShell

### Error "Gradle build failed"
- Actualiza Gradle en Android Studio
- File > Invalidate Caches and Restart

### La app no se actualiza
- Limpia el build: `npm run build`
- Sincroniza de nuevo: `npx cap sync android`
- En Android Studio: Build > Clean Project

## 📝 Notas Importantes

1. **IndexedDB**: Funciona nativamente en WebView de Android
2. **Almacenamiento**: Los datos persisten incluso después de cerrar la app
3. **Audio**: La síntesis de voz funciona en Android
4. **Permisos**: No se necesitan permisos especiales para esta app

## 🎨 Optimizaciones Móviles Ya Implementadas

- ✅ Viewport responsive configurado
- ✅ Touch-friendly buttons y inputs
- ✅ Media queries para pantallas pequeñas
- ✅ Navegación optimizada para móvil
- ✅ Gestos táctiles soportados
