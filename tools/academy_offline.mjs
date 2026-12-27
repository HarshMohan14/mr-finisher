// Run after npm run build. Use the exact same bundled client and local models.
import fs from 'node:fs';
import {build} from 'esbuild';
import {gzipSync} from 'node:zlib';
const files=fs.readdirSync('dist/assets');
const entry=ext=>'dist/assets/'+files.find(f=>f.startsWith('index-')&&f.endsWith(ext));
const {outputFiles}=await build({entryPoints:[entry('.js')],bundle:true,format:'esm',write:false,minify:true,legalComments:'inline'});
const client=outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const css=fs.readFileSync(entry('.css'),'utf8');
const resources=[];
for(const name of fs.readdirSync('dist/models')){
  const type={json:'application/json',png:'image/png',jpg:'image/jpeg',bin:'application/octet-stream'}[name.split('.').pop()];
  if(!type)continue;
  const data=fs.readFileSync('dist/models/'+name);
  const zip=name.endsWith('.bin')||name.endsWith('.json');
  resources.push([name,type,zip,(zip?gzipSync(data):data).toString('base64')]);
}
let html=fs.readFileSync('dist/index.html','utf8')
  .replace(/<script type="module".*?<\/script>/g,'')
  .replace(/<link rel="(?:modulepreload|stylesheet)"[^>]*>/g,'')
  .replace('</head>',()=>'<style>'+css+'</style></head>');
const preload=`
const models={};
const packed=JSON.parse(document.getElementById('models').textContent);
document.getElementById('models').remove();
for(const [name,type,zip,encoded] of packed){
  const raw=atob(encoded), bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  const file=new Blob([bytes],{type});
  const blob=zip?new Blob([await new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()],{type}):file;
  models[name]=URL.createObjectURL(blob);
}
packed.length=0;
window.mrModels=models;
`;
html=html.replace('</body>',()=>'<script type="application/json" id="models">'+JSON.stringify(resources)+'</script><script type="module">{'+preload+'}\n'+client+'\n</script></body>');
const out=process.argv[2]??'Mr-Finisher-Refined.html';
fs.writeFileSync(out,html);
console.log(out,resources.length,'assets');
