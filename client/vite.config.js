import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  // default base: '/'
  base: '/',

  resolve: {
    alias: [
      // Vite 8 no longer sniffs the "browser" field, which points react-datepicker 4
      // at its UMD bundle; use its ESM build ("module") as Vite 4 did.
      { find: /^react-datepicker$/, replacement: 'react-datepicker/dist/es/index.js' },
    ],
  },
})
