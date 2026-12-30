import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  envPrefix: 'PF_PUBLIC_CLIENT_',
  build: { outDir: 'dist/promptforge' },
  plugins: [react()],
})
