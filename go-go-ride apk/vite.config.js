import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// One version number for the whole app: the Android build file.
const gradle = fs.readFileSync(new URL('./android/app/build.gradle', import.meta.url), 'utf8')
const appVersion = gradle.match(/versionName\s+"([^"]+)"/)[1]

const here = (path) => fileURLToPath(new URL(path, import.meta.url))

// In development the browser talks to Vite only; /api and /uploads are
// proxied to the FastAPI backend, so there is no CORS setup and the same
// relative URLs work everywhere. Production / mobile builds set VITE_API_URL.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.BACKEND_ORIGIN || 'http://localhost:8000'

  return {
    plugins: [react()],
    define: { __APP_VERSION__: JSON.stringify(appVersion) },
    // Offline games use the server's own rules (src/games/offlineRules.js), so building the app needs
    // backend-node beside it with its packages installed (chess.js).
    resolve: {
      alias: { '@games': here('../backend-node/src/games'), 'node:crypto': here('./src/games/random.js') },
    },
    server: {
      port: 5173,
      // Only the rules: the rest of the project folder holds private files.
      fs: { allow: ['.', '../backend-node/src', '../backend-node/node_modules/chess.js'] },
      proxy: {
        '/api': { target: backend, changeOrigin: true },
        '/uploads': { target: backend, changeOrigin: true },
      },
    },
    preview: {
      port: 4173,
      proxy: {
        '/api': { target: backend, changeOrigin: true },
        '/uploads': { target: backend, changeOrigin: true },
      },
    },
    build: {
      chunkSizeWarningLimit: 1200,
    },
  }
})
