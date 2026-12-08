# JD studio — App Nativa Android (.apk) y Almacenamiento Real

La aplicación ya está preparada con **Capacitor** (`@capacitor/filesystem` y `@capacitor/app`) para almacenar proyectos, materiales y carpetas privadas cifradas directamente en el disco real del dispositivo en lugar de depender de `localStorage`.

## Dónde se guardan tus archivos
- **En App Android instalada (`.apk`)**:
  - Proyectos activos, materiales y carpetas privadas cifradas se guardan como archivos `.json` reales en el almacenamiento interno privado de la app (`Directory.Data/JDstudio`).
  - Al pulsar el botón de **Exportar a dispositivo** en una tarjeta o en el modal **Almacenamiento Real**, se guarda una copia accesible en `Documents/JDstudio/`.
- **En Navegador Web / PWA**:
  - Usa **IndexedDB Persistente** (`navigator.storage.persist()`) con capacidad mucho mayor a los 5 MB de `localStorage` y migra automáticamente proyectos antiguos.

## Cómo generar el archivo `.apk`

### Opción A — Sin instalar nada en tu PC (GitHub Actions)
1. Sube este proyecto a un repositorio de **GitHub**.
2. Entra a la pestaña **Actions** de tu repositorio.
3. Ejecuta el flujo **Build JD studio Android APK** (se ejecuta automáticamente al hacer `push` a `main`/`master` o manualmente con **Run workflow**).
4. Al terminar (~2-3 minutos), descarga el artefacto **`jdstudio-debug-apk`** (`app-debug.apk`) e instálalo en tu Android.

### Opción B — En tu PC con Android Studio
1. Instala Node.js >= 20 y Android Studio (con Android SDK).
2. Ejecuta:
   ```bash
   npm install
   npm run cap:android
   ```
3. En Android Studio presiona **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

## Conectar Gyx Ai y Carpetas Privadas dentro del `.apk`
Dentro de la app instalada, abre el botón de **Disco / Almacenamiento** en la barra superior de Inicio, pega la URL de tu servidor desplegado (por ejemplo `https://tu-app.onrender.com`) y presiona **Guardar y Probar**.
