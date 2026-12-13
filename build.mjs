import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';
// Embed the Blender export in the standalone file. No fetch or file:// CORS.
const model={name:'embedded-glb',setup(builder){
  builder.onLoad({filter:/\.glb$/},({path})=>({
    contents:gzipSync(fs.readFileSync(path),{level:9}),loader:'binary'
  }));
}};
const result=await build({entryPoints:['src/entry.js'],bundle:true,write:false,minify:true,format:'iife',target:['es2020'],loader:{'.geojson':'json'},legalComments:'inline',plugins:[model]});
const html=fs.readFileSync('src/index.html','utf8').replace('/*STYLE*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*APP*/',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
fs.writeFileSync('index.html',html);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/index.html',html);
fs.copyFileSync('node_modules/three/LICENSE','THREE-LICENSE.txt');
const studio=await build({entryPoints:['src/studio.js'],bundle:true,write:false,minify:true,format:'iife',target:['es2020'],legalComments:'inline'});
const preview=fs.readFileSync('src/styles.html','utf8')
  .replace('/*STYLE*/',()=>fs.readFileSync('src/studio.css','utf8'))
  .replace('/*APP*/',()=>studio.outputFiles[0].text.replace(/[ \t]+$/gm,'').replace(/<\/script/gi,'<\\/script'));
for(const path of ['styles.html','dist/styles.html'])fs.writeFileSync(path,preview);
const atlas=await build({entryPoints:['src/pixel.js'],bundle:true,write:false,minify:true,format:'iife',target:['es2020'],loader:{'.geojson':'json'},legalComments:'inline'});
const pixel=fs.readFileSync('src/pixel.html','utf8')
  .replace('/*STYLE*/',()=>fs.readFileSync('src/pixel.css','utf8'))
  .replace('/*APP*/',()=>atlas.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'));
for(const path of ['pixel.html','dist/pixel.html'])fs.writeFileSync(path,pixel);
console.log('已生成可离线打开的 index.html、styles.html 和 pixel.html');
