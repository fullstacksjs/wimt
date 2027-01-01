import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { extname } from 'node:path'
import { createApi } from './server.js'

const api = createApi(process.env.WIMT_DB)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
}

createServer((req, res) => {
  const path = req.url.split('?')[0]
  if (path === '/api' || path.startsWith('/api/')) {
    req.url = path.slice(4) || '/'
    return api(req, res)
  }
  if (path === '/healthz') return res.end('ok')
  const file = path === '/' ? '/index.html' : path
  const type = types[extname(file)]
  // Only serve regular build files. Never expose the runtime or database.
  if (!['GET', 'HEAD'].includes(req.method) || !type ||
      !/^\/(assets\/)?[\w-][\w.-]*$/.test(file) ||
      !statSync('dist' + file, { throwIfNoEntry: false })?.isFile()) {
    return res.writeHead(404).end()
  }
  res.setHeader('Content-Type', type)
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.method === 'HEAD') return res.end()
  createReadStream('dist' + file).on('error', () => res.destroy()).pipe(res)
}).listen(3000, '0.0.0.0')
