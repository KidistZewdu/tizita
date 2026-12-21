import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

// A single local document for PCs without Node or a network connection.
// Bundle the very same React page, styles, fonts and lazy 3D imports.
const root=fileURLToPath(new URL('../',import.meta.url))
const source=(name)=>readFile(join(root,name),'utf8')
const layout=await source('app/layout.tsx')
const imports=layout.split('\n').filter(line=>/^import '/.test(line)).join('\n')
const result=await build({
  stdin:{
    contents:imports+"\nimport {createRoot} from 'react-dom/client'\nimport Page from './page'\ncreateRoot(document.querySelector('#root')).render(<Page/>)",
    loader:'tsx',
    resolveDir:join(root,'app')
  },
  define:{'process.env.NODE_ENV':'"production"'},
  jsx:'automatic',target:'es2023',format:'iife',platform:'browser',
  bundle:true,write:false,minify:true,charset:'utf8',legalComments:'inline',
  loader:{'.woff':'dataurl','.woff2':'dataurl'},
  outfile:join(root,'dist','app.js')
})
const data=ext=>result.outputFiles.find(f=>f.path.endsWith(ext)).text
const icon='data:image/svg+xml;base64,'+Buffer.from(await source('public/sun.svg')).toString('base64')
const script=data('.js').replaceAll('/sun.svg',icon).replaceAll(/<\/script/gi,'<\\/script')
const styles=data('.css')
const notices=(await source('THIRD_PARTY_NOTICES.txt')).replaceAll('&','&amp;').replaceAll('<','&lt;')
if(/url\((?!["']?data:)/.test(styles))
  throw Error('Unbundled image or font in offline build')
const html=[
  '<!doctype html><html lang="en"><head><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<title>Tizita · ትዝታ — Bahir Dar through time</title>',
  '<meta name="description" content="Explore Lake Tana, travel from 2016 to an imagined Bahir Dar in 2050, and fly among the towers in 3D.">',
  '<link rel="icon" href="'+icon+'"><style>'+styles+'</style></head>',
  '<body><div id="root"></div>',
  '<template id="third-party-notices">'+notices+'</template>',
  '<script>'+script+'</script></body></html>'
].join('\n')
await mkdir(join(root,'dist'),{recursive:true})
await writeFile(join(root,'dist','Tizita.html'),html)
console.log('Saved dist/Tizita.html • '+(Buffer.byteLength(html)/1e6).toFixed(2)+' MB')
