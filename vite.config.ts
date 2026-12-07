import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The footer's copyright year in the prerendered pages (see src/lib/hydration.ts).
  // Both builds in `npm run build` read this config, so they always agree.
  define: { __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()) },
})
