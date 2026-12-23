// Embed the local Vite build for file:// play without network access.
import {readFileSync,writeFileSync} from 'node:fs'
import {extname} from 'node:path'

const type={'.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png',
  '.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff'}
const inline=file=>'data:'+type[extname(file)]+';base64,'+readFileSync('dist/'+file).toString('base64')
const assets=Object.fromEntries(['starbase.glb','cielo.jpg','ruido.png'].map(name=>[name,inline(name)]))
const licenses=['three','@fontsource-variable/space-grotesk','@fontsource/ibm-plex-mono']
  .map(pkg=>readFileSync('node_modules/'+pkg+'/LICENSE','utf8')).join('\n')
let html=readFileSync('dist/index.html','utf8')
html=html.replace(/<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/,(_,file)=>{
  const css=readFileSync('dist'+file,'utf8').replace(/\/assets\/[\w.-]+\.woff2?/g,inline)
  return '<style>'+css+'</style>'
}).replace(/\/assets\/[\w.-]+\.svg/g,inline)
html=html.replace(/<script type="module"[^>]+src="([^"]+)"[^>]*><\/script>/,(_,file)=>{
  const js=readFileSync('dist'+file,'utf8')
  return '<script type="module">window.starbaseFiles='+JSON.stringify(assets)+';\n'+js+'</script>'
})
if(!html.includes('window.starbaseFiles=')||html.includes('="/assets/')) throw Error('Recursos sin integrar')
writeFileSync('Starship.html',html+'\n<!--\n'+licenses+'\n-->\n')
console.log('Versión portátil guardada en Starship.html')
