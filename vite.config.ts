import { defineConfig } from 'vite'
const proxy = { '/rooms': { target: 'ws://localhost:8787', ws: true } }
export default defineConfig({
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/*.sqlite*'],
    },
    proxy,
  },
  preview: { proxy },
})
