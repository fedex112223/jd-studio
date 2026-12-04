# Despliegue de JDstudio en Render.com

Este proyecto incluye configuración lista para desplegar en **Render** usando `render.yaml` (Blueprint) o de forma manual como **Web Service** o **Docker**.

## Opción 1: Despliegue automático con Blueprint (`render.yaml`)

1. Sube tu repositorio actualizado a GitHub.
2. Entra a [https://dashboard.render.com](https://dashboard.render.com).
3. Haz clic en **New +** → **Blueprint**.
4. Conecta tu repositorio de GitHub (`render.yaml` será detectado automáticamente).
5. Si deseas usar el generador IA, ingresa tu `GEMINI_API_KEY` cuando Render lo solicite (es opcional: la app y el estudio 2D/3D funcionan aunque quede vacío).
6. Haz clic en **Apply** y espera a que termine el build.

## Opción 2: Configuración manual (Web Service Node.js)

- **Runtime**: `Node`
- **Build Command**: `npm install --include=dev && npm run build`
- **Start Command**: `npm run start`
- **Health Check Path**: `/api/health`
- **Variables de entorno**:
  - `NODE_ENV` = `production`
  - `NODE_VERSION` = `22.14.0`
  - `GEMINI_API_KEY` = *(tu clave de Gemini, opcional)*

> **Nota**: `server.ts` se compila automáticamente a `server.js` durante `npm run build` mediante `esbuild`, y escucha en `0.0.0.0:$PORT` para compatibilidad total con Render.
