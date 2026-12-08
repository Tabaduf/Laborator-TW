import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // portul fix 5173 (nu sare pe 5174 dacă e ocupat); host true = ascultă și pe 127.0.0.1
  server: { port: 5173, strictPort: true, host: true },
})
