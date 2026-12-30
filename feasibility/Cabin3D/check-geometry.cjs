// Instrument the local source bundle only for this scene inspection.
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild')
const {readFileSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const source=readFileSync('viewer.js','utf8')+'\nwindow.sceneCheck={explorer,renderer,cam,model,controls,T}'
const code=buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
const html=readFileSync('template.html','utf8').replace('</style>',()=>['installation.css','systems.css','atlas.css'].map(f=>readFileSync(f,'utf8')).join('\n')+'</style>').replace('/*BUNDLE*/',()=>code)
;(async()=>{
 const browser=await chromium.launch({headless:true,channel:'msedge',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720}})
   await page.route('**/CabinAtlas.html',route=>route.fulfill({body:html,contentType:'text/html'}))
   await page.goto(pathToFileURL('CabinAtlas.html').href)
   const result=await page.evaluate(()=>{
     const {explorer,renderer,cam,model,T}=window.sceneCheck
     const {state,objects,routes,lookup}=explorer.geometry
     const fail=(ok,message)=>{if(!ok)throw Error(message)}
     const nominal=JSON.stringify(model)
     const base=new Map()
     const position=g=>g.getWorldPosition(new T.Vector3())
     const attached=Object.values(model.systems.devices).filter(n=>n.host)
     const groups=Object.values(model.psu.rows)
     const calls=[]
     let frames=0
     function check(){
       explorer.geometry.apply()
       const seen=new Map()
       explorer.world.traverseVisible(g=>{
         if(g.isGroup&&g.name)seen.set(g.name,(seen.get(g.name)||0)+1)
       })
       for(const n of attached){
         const mesh=lookup.get(n.id)[0],host=lookup.get(n.host)[0]
         fail(seen.get(n.id)===1,n.id+' visible twice or missing')
         const delta=position(mesh).sub(position(host))
         if(!base.has(n.id))base.set(n.id,delta)
         fail(base.get(n.id).distanceTo(delta)<1e-7,n.id+' detached')
       }
       for(const [g,record] of objects){
         fail(g.position.distanceTo(record.initial.clone().addScaledVector(record.offset,state.amount))<1e-8,record.key+' drift')
         if(record.layer==='Shell'&&record.key.startsWith('wall'))fail(Math.abs(record.offset.z)===1.3,'Wall offset')
       }
       for(const r of groups){
         const unit=lookup.get(r.id)[0]
         fail(unit.children.filter(g=>g.name===r.seats[0].vent).length===1,'Duplicate vent')
         fail(unit.children.every(g=>g.parent===unit),'Detached fitting')
       }
       const matrix=new T.Matrix4()
       for(const {mesh} of routes.values()){
         if(!mesh.visible)continue
         for(let i=0;i<mesh.count;i++){
           mesh.getMatrixAt(i,matrix)
           const {a,b,edges}=mesh.userData.segments[i]
           for(const e of edges){
             for(const [p,key,t] of [[a,e.source,-.5],[b,e.target,.5]]){
               if(e.boundary===key||p!==e.points[t<0?0:e.points.length-1])continue
               const g=lookup.get(key)?.[0]
               if(!g)continue
               const actual=new T.Vector3(0,t,0).applyMatrix4(matrix)
               const target=position(g)
               if(e.provenance==='Existing modeled route'||model.systems.devices[key]?.existing){
                 const [x,y,z]=p
                 const offset=objects.get(g.parent)?.offset||objects.get(g).offset
                 target.set(x,z,y).addScaledVector(offset,state.amount)
               }
               fail(actual.distanceTo(target)<.0001,e.id+' endpoint '+key)
             }
           }
         }
       }
       fail(renderer.clippingPlanes.length===Number(state.shape==='Sliced'),'Clip state')
       frames++
     }
     state.layers.clear()
     for(const shape of ['Whole','Cutaway','Sliced']){
       state.shape=shape
       for(const axis of ['x','z'])for(const side of [-1,1]){
         state.axis=axis
         state.side=side
         for(const amount of [0,.25,.5,.75,1]){state.amount=amount;check()}
       }
     }
     for(let i=0;i<20;i++)for(const amount of [1,0]){state.amount=amount;check()}
     fail(JSON.stringify(model)===nominal,'Model changed')
     for(const shape of ['Cutaway','Sliced']){
       state.shape=shape
       state.amount=shape==='Sliced'?1:0
       explorer.geometry.apply()
       renderer.render(explorer.world,cam)
       calls.push({shape,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles})
     }
     return {frames,hosted:attached.length,calls}
   })
   assert.equal(result.frames,100)
   console.log(result)
 }finally{await browser.close()}
})()
