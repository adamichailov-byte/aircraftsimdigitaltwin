const fs=require('fs')
require('child_process').execFileSync('python',['model.py'],{stdio:'inherit'})
const code=require('esbuild').buildSync({entryPoints:['viewer.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
const license=path=>'data:text/plain;charset=utf-8,'+encodeURIComponent(fs.readFileSync(path,'utf8'))
fs.writeFileSync('CabinAtlas.html',fs.readFileSync('template.html','utf8').replace('</style>',()=>fs.readFileSync('installation.css','utf8')+fs.readFileSync('systems.css','utf8')+fs.readFileSync('atlas.css','utf8')+'</style>').replace('../license.txt',license('../license.txt')).replace('node_modules/three/LICENSE',license('node_modules/three/LICENSE')).replace('/*BUNDLE*/',()=>code))
