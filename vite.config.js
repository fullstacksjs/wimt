import { defineConfig } from 'vite'
import { createApi } from './server.js'
import { mkdirSync } from 'node:fs'

function install(server) {
  mkdirSync('.data', { recursive: true })
  server.middlewares.use('/api', createApi(process.env.WIMT_DB || '.data/wimt.sqlite'))
}

export default defineConfig({
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.data/**'] } },
  plugins: [{ name: 'wimt-api', configureServer: install, configurePreviewServer: install }],
})
