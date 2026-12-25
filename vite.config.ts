import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Two pages: the public site, and the owner's private invoice page.
  build: { rolldownOptions: { input: ['index.html', 'invoice/index.html'] } },
  // The footer's copyright year in the prerendered pages (see src/lib/hydration.ts).
  // Both builds in `npm run build` read this config, so they always agree.
  define: { __BUILD_YEAR__: JSON.stringify(new Date().getFullYear()) },
})
