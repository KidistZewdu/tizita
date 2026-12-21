import { fileURLToPath } from 'node:url'
if (process.platform === 'win32') {
  process.env.NEXT_TEST_WASM_DIR = fileURLToPath(new URL('./node_modules/@next/swc-wasm-nodejs/', import.meta.url))
}
export default { output: 'export', devIndicators: false, experimental: { cpus: 2 } }
