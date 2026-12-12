// A single, double-clickable copy. Keep all of the large photographs out of
// Rollup's module graph and out of the networked game's initial download.
import {build} from 'vite'
import {readFile,writeFile,readdir} from 'node:fs/promises'
import {basename} from 'node:path'
import {strict as assert} from 'node:assert'
const url=process.argv[2]?new URL(process.argv[2]):null
if(url)assert(url.protocol==='https:'&&!url.username&&!url.password,'Provide a public https game address')
const version=JSON.parse(await readFile('package.json','utf8')).version.replace(/\.0$/,'')
const file='Mossmere-v'+version+'-offline.html'
const data=async(path,mime)=>'data:'+mime+';base64,'+(await readFile(path)).toString('base64')
const crest=await data('public/crest.svg','image/svg+xml')
const plates={}
for(const name of await readdir('public/moments')){
 if(name.endsWith('.webp'))plates[basename(name,'.webp')]=await data('public/moments/'+name,'image/webp')
}
const bundle=await build({
 configFile:false,publicDir:false,logLevel:'warn',
 build:{write:false,assetsInlineLimit:1000000,cssCodeSplit:false,modulePreload:false,
  chunkSizeWarningLimit:2500,
  rollupOptions:{input:'src/main.js',output:{format:'iife',inlineDynamicImports:true}}
 },
 plugins:[{name:'local-mossmere',enforce:'pre',transform(src,id){
  if(id.endsWith('/src/momentIndex.js')){
   const art="'/moments/'+(portraits.has(m.art)?m.art:'dawn')+'.webp'"
   assert(src.includes(art))
   return src.replace(art,"window.mossmerePlates[portraits.has(m.art)?m.art:'dawn']")
  }
  // A file path may contain a private account or folder name. Only copy the
  // replay's parameters, optionally attached to a supplied public game URL.
  if(id.endsWith('/src/ui.js'))return src.replace('const url=game.link(', 'let url=game.link(').replace('try{await navigator.clipboard.writeText(url);','url=window.portableLink(url);try{await navigator.clipboard.writeText(url);')
  if(id.endsWith('/src/moments.js'))return src.replace('async copyLink(link,label){','async copyLink(link,label){link=window.portableLink(link);').replace("if(q.get('moments')==='sagas')","if(q.get('moments')==='sagas'||(!location.search&&!location.hash))")
  if(id.endsWith('/src/main.js'))return src.replace("if(query.has('moments')&&!memory)book.open()","if((query.has('moments')||(!location.search&&!location.hash))&&!memory)book.open()")
 }}]
})
const script=bundle.output.find(o=>o.isEntry).code
const css=bundle.output.find(o=>o.fileName.endsWith('.css')).source
assert(css.includes('data:font/')||css.includes('data:application/'))
assert(!css.includes('/assets/')&&!script.includes('/moments/'))
assert(script.match(/portableLink/g)?.length===2)
const notices=await readFile('public/third-party-notices.txt','utf8')
const bootstrap='window.mossmerePlates='+JSON.stringify(plates)+';window.portableLink=href=>{const u=new URL(href);return '+JSON.stringify(url?.href||'')+'+u.search+u.hash};'
const page=(await readFile('index.html','utf8'))
 .replace('</head>',()=>'<style>'+css+'</style></head>')
 .replace('<script type="module" src="/src/main.js"></script>',()=>'<script type="text/plain" id="licenses">'+notices.replace(/<\/script/gi,'<\\/script')+'</script><script>'+bootstrap+'</script><script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>')
 .replaceAll('/crest.svg',crest)
await writeFile(file,page)
console.log(file,Object.keys(plates).length,'illustrations')
