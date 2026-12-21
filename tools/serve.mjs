import { createServer } from 'node:http'
import { createReadStream, readdirSync, realpathSync } from 'node:fs'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const host = '127.0.0.1'
const port = Number(process.env.PORT ?? 4200)
const root = fileURLToPath(new URL('../out/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8', '.json': 'application/json', '.map': 'application/json',
  '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.gif': 'image/gif',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
}

// Only serve regular files in this export. Never use a request as a disk path.
const files = new Map()
function index(directory, prefix = '') {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue
    const disk = join(directory, entry.name)
    const key = prefix + '/' + entry.name
    if (entry.isDirectory()) index(disk, key)
    if (!entry.isFile()) continue
    files.set(key, disk)
    if (entry.name.endsWith('.html')) files.set(key.slice(0, -5), disk)
    if (entry.name === 'index.html') {
      files.set(prefix + '/', disk)
      if (prefix) files.set(prefix, disk)
    }
  }
}

try {
  index(realpathSync.native(root))
} catch (error) {
  if (error.code !== 'ENOENT') throw error
}
if (!files.has('/')) {
  console.error('No exported homepage. Run npm run build first.')
  process.exit(1)
}

const server = createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Cache-Control', 'no-cache')
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end()
    return
  }
  let file
  try {
    file = files.get(decodeURIComponent(req.url.split('?')[0]))
    // Also reject links substituted for an indexed file while the server runs.
    if (file && realpathSync.native(file) !== file) file = undefined
  } catch {
    file = undefined
  }
  if (!file) return res.writeHead(404).end('Not found')
  res.setHeader('Content-Type', types[extname(file).toLowerCase()] ?? 'application/octet-stream')
  if (req.method === 'HEAD') return res.end()
  const stream = createReadStream(file)
  stream.on('error', () => res.headersSent ? res.destroy() : res.writeHead(500).end())
  res.on('close', () => stream.destroy())
  stream.pipe(res)
})
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Port ' + port + ' is already in use.' : error.message)
  process.exitCode = 1
})
server.listen(port, host, () => console.log('Tizita is ready at http://' + host + ':' + server.address().port))
