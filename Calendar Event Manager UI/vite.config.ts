import { defineConfig } from 'vite'
import fs from 'fs'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => {
  const devCertificatePath = path.resolve(__dirname, '../src/main/resources/demo3-dev.p12')
  const useLocalHttps = command === 'serve' && fs.existsSync(devCertificatePath)

  return {
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },

  // File types to support raw imports. Never add .css, .tsx, or .ts files to this.
  assetsInclude: ['**/*.svg', '**/*.csv'],
  server: {
    host: '0.0.0.0',
    port: 5173,
    ...(useLocalHttps
      ? {
          https: {
            pfx: fs.readFileSync(devCertificatePath),
            passphrase: 'changeit',
          },
        }
      : {}),
  },
  }
})
