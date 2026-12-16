// Build synchronized, content-verified assets before publishing.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),z=require('node:zlib');
const file=path.resolve(__dirname,'../../public/index.html');
const sum=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const html=fs.readFileSync(file);
const br=z.brotliCompressSync(html,{params:{[z.constants.BROTLI_PARAM_QUALITY]:10}});
if(!z.brotliDecompressSync(br).equals(html))throw Error('Page failed Brotli round trip');
fs.writeFileSync(file+'.br',br);
fs.writeFileSync(file+'.hashes.json',JSON.stringify({html:sum(html),br:sum(br)})+'\n');
console.log(html.length,br.length);
