// Instrument the local source bundle only for this scene inspection.
const {chromium}=require('playwright-core')
const {renderViewer}=require('../build.cjs')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const html=renderViewer({minify:false,instrument:'window.sceneCheck={explorer,renderer,cam,model,controls,T}'})
;(async()=>{
 const options={headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}
 const browser=await chromium.launch({...options,channel:'msedge'}).catch(error=>{
   if(!process.env.ATLAS_CHROMIUM)throw error
   return chromium.launch({...options,executablePath:process.env.ATLAS_CHROMIUM})
 })
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720}})
   await page.route('**/CabinAtlas.html',route=>route.fulfill({body:html,contentType:'text/html'}))
   await page.goto(pathToFileURL('CabinAtlas.html').href,{timeout:120000})
   const result=await page.evaluate(()=>{
     const {explorer,renderer,cam,model,T}=window.sceneCheck
     const {state,objects,routes,lookup}=explorer.geometry
     const fail=(ok,message)=>{if(!ok)throw Error(message)}
     const slots=new Set()
     for(const group of lookup.values()){
       for(const mesh of group)mesh.traverse(child=>{
         for(const slot of child.userData.sourceSlots||[])slots.add(slot.layer)
       })
     }
     for(const layer of ['carpet','ends','bins1','bins-1','wall1','wall-1','roof1','roof-1','frame','arms','belt','shell','tray','pocket','loom','carrier','trim']){
       fail(slots.has(layer),'Missing batch source '+layer)
     }
     const nominal=JSON.stringify(model)
     const base=new Map()
     const position=g=>g.getWorldPosition(new T.Vector3())
     const attached=Object.values(model.systems.devices).filter(n=>n.host)
     const groups=Object.values(model.psu.rows)
     const calls=[]
     let frames=0
     function terminal(e,key,g){
       // Measure the face of the actual plug in the merged device mesh.
       // The plug centres and face depths below are independent of the graph.
       const id=key.split('-')[0]
       const data=e.medium==='data'
       const source=e.source===key
       const side=Math.sign(model.systems.devices[e.target].center[1]-model.systems.devices[e.source].center[1])
       const z=id==='IFE'?(data?.041:-.041):id==='USB'?0:source?side*(data?.12:.078):data?.026:-.026
       const y=id==='IFE'?-.024:0
       const positive=id==='SEB'&&source
       let x=positive?-Infinity:Infinity
       const pos=g.children.find(m=>m.material.vertexColors).geometry.attributes.position
       for(let i=0;i<pos.count;i++){
         if(Math.abs(pos.getZ(i)-z)>.014||Math.abs(pos.getY(i)-y)>.013)continue
         x=positive?Math.max(x,pos.getX(i)):Math.min(x,pos.getX(i))
       }
       return g.localToWorld(new T.Vector3(x,y,z))
     }
     let maxGap=0,terminals=0
     function checkRoutes(){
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
               let target=position(g)
               if(e.physical&&model.systems.devices[key]?.host){
                 target=terminal(e,key,g)
                 terminals++
                 maxGap=Math.max(maxGap,actual.distanceTo(target))
               }else if(e.service){
                 const kind=e.service.kind
                 if(kind==='lamp'&&t>0)target.y+=.119
                 if(kind==='call')target.y+=.097
                 if(kind==='lid')target.add(new T.Vector3(-.157,.07,.174))
                 if(kind==='mask'){
                   if(t<0)target.add(new T.Vector3(0,-.046,Math.sign(e.points[0][1]-e.points.at(-1)[1])*.115))
                   else target.y-=.211
                 }
                 if(kind==='lamp'&&t<0){
                   const [x,y,z]=p
                   target.set(x,z,y).addScaledVector(objects.get(g).offset,state.amount)
                 }
               }else if(e.provenance==='Existing modeled route'||model.systems.devices[key]?.existing){
                 const [x,y,z]=p
                 const offset=objects.get(g.parent)?.offset||objects.get(g).offset
                 target.set(x,z,y).addScaledVector(offset,state.amount)
               }
               fail(actual.distanceTo(target)<.0001,e.id+' endpoint '+key+' '+actual.distanceTo(target))
             }
           }
         }
       }
     }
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
         const [x,y,z]=n.center
         fail(objects.get(mesh).initial.distanceTo(new T.Vector3(x,z,y))<1e-8,n.id+' nominal position')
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
       checkRoutes()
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
     // Every combination must show the union, including shared devices and
     // the controller's power link when only communication is selected.
     const keys=['power','data','air','call','oxygen']
     const enabled=key=>explorer.graph.membership.get(key)&&keys.some(k=>state.systems.has(k)&&explorer.graph.membership.get(key).has(k))
     const present=key=>lookup.get(key).some(g=>g.visible&&g.parent.visible)
     state.amount=0
     state.shape='Cutaway'
     for(let mask=1;mask<32;mask++){
       state.systems=new Set(keys.filter((key,i)=>mask&(1<<i)))
       explorer.geometry.apply()
       const drawn=new Set()
       for(const {mesh} of routes.values()){
         if(!mesh.visible)continue
         for(const segment of mesh.userData.segments.slice(0,mesh.count)){
           for(const e of segment.edges)drawn.add(e.id)
         }
       }
       for(const e of explorer.graph.edges){
         const expected=e.points&&(state.systems.has(e.system)||state.systems.has(e.secondary))
         fail(drawn.has(e.id)===!!expected,'System filter '+mask+' '+e.id)
       }
       for(const key of ['PDU','SEB-7L','IFE-7A','USB-7A','AP-F','PACK','VENT-7B','CALL-7A','READ-7B','MASK-7A','DOOR-7L','PSU-7R']){
         fail(present(key)===!!enabled(key),'Equipment filter '+mask+' '+key)
       }
       fail(!present('mainDeck_row7L')&&!present('carpet'),'Unrelated furnishings')
     }
     state.systems.clear()
     explorer.geometry.apply()
     // Compare rendered assembled paths across scopes, then exercise both
     // banks through the complete separation cycle with the pocket fixed.
     state.amount=0
     state.shape='Cutaway'
     explorer.select('')
     state.layers.clear()
     explorer.geometry.apply()
     const assembled=new Map()
     const matrix=new T.Matrix4()
     function sample(save){
       let count=0
       for(const {mesh} of routes.values()){
         if(!mesh.visible)continue
         for(let i=0;i<mesh.count;i++){
           const s=mesh.userData.segments[i]
           if(!s.section||s.section.owner==='deck')continue
           mesh.getMatrixAt(i,matrix)
           const p=new T.Vector3(0,-.5,0).applyMatrix4(matrix)
           if(save)assembled.set(s.a,p)
           else fail(p.distanceTo(assembled.get(s.a))<1e-4,'Local route drift')
           count++
         }
       }
       return count
     }
     sample(true)
     const slider=document.querySelector('#spread')
     function spread(amount){
       slider.value=amount
       slider.oninput({target:slider})
       explorer.world.updateMatrixWorld(true)
       fail(renderer.clippingPlanes.length===0,'Clipping in local scope')
     }
     for(const key of ['IFE-7A','IFE-7B','IFE-1A','IFE-8C','IFE-13D']){
       explorer.select(key,true)
       spread(0)
       fail(sample(false)>0,'Missing local route')
       const pair=lookup.get(model.systems.devices[key].host)[0]
       const pocket=pair.children.find(m=>m.userData.part==='tray'&&!m.userData.hinged)
       const tray=pair.children.find(m=>m.userData.hinged)
       const initial=pocket.matrixWorld.clone()
       document.querySelector('#toggleTrays').click()
       explorer.world.updateMatrixWorld(true)
       fail(pocket.matrixWorld.equals(initial)&&tray.rotation.z<-1,'Tray hinge')
       document.querySelector('#toggleTrays').click()
       fail(tray.rotation.z===0,'Tray did not stow')
       for(let i=0;i<4;i++){
         for(const amount of [0,25,50,75,100,75,50,25,0]){
           spread(amount)
           checkRoutes()
           if(amount===100)fail(explorer.geometry.guides.count>0,'No separation guides')
           if(!amount)sample(false)
         }
       }
     }
     const resources=[]
     for(let i=0;i<50;i++){
       explorer.select('IFE-7A',true)
       renderer.render(explorer.world,cam)
       explorer.select('PSU-7L')
       renderer.render(explorer.world,cam)
       if(i%10===9)resources.push({...renderer.info.memory})
     }
     fail(resources.every(r=>r.geometries===resources.at(-1).geometries&&r.textures===resources.at(-1).textures),'Resource growth')
     fail(JSON.stringify(model)===nominal,'Model changed in local view')
     return {frames,hosted:attached.length,calls,terminals,maxGap,resources}
   })
   assert.equal(result.frames,100)
   console.log(result)
 }finally{await browser.close()}
})()
