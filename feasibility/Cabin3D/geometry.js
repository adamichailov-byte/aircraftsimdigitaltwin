import * as T from 'three'
import {media,layers,segmentsFor} from './systemGraph.mjs'
const $=s=>document.querySelector(s)
const v=(x,y,z)=>new T.Vector3(x,y,z)

export function cabinGeometry(model,interior,world,installed,pairs,equipment,cam,look,renderer,graph,psu,air){
 const hull=new T.Group(),services=new T.Group()
 world.add(hull,services)
 const surfaces=[]
 const rowX=Object.values(model.nodes).filter(n=>n.kind==='Seats'&&n.pos[1]<0).map(n=>n.pos[0])
 const min=-.08,max=15.28
 for(const group of interior.children){
   if(group===installed)continue
   for(const m of group.children){
     const copy=m.clone()
     copy.material=m.material.clone()
     copy.material.side=T.DoubleSide
     surfaces.push(copy)
   }
 }
 function panel(part,color,x,y,z,w,h,d){
   const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.42,metalness:.18}))
   m.userData.part=part;m.position.set(x,y,z)
   surfaces.push(m)
   return m
 }
 for(const side of [-1,1]){
   const part='wall'+side
   const spans=[min,...rowX.flatMap(x=>[x-.156,x+.156]),max]
   for(let i=1;i<spans.length;i++){
     const x=(spans[i-1]+spans[i])/2,w=spans[i]-spans[i-1]
     if(i%2)panel(part,0xcbd6e3,x,1.07,side*1.535,w,2.14,.045)
     else{
       panel(part,0xcbd6e3,x,.43,side*1.535,w,.86,.045)
       panel(part,0xcbd6e3,x,1.69,side*1.535,w,.90,.045)
       panel(part,0x304962,x,1.035,side*1.525,w,.35,.02)
       panel(part,0x7192b4,x,1.035,side*1.537,w-.06,.29,.005)
     }
   }
   panel(part,0x516981,7.6,.61,side*1.56,15.36,.035,.01)
   panel(part,0x8297ae,7.6,.11,side*1.56,15.36,.22,.01)
   panel('roof'+side,0xc5d0dc,7.6,2.201,side*.77,15.36,.025,1.54)
   panel('roof'+side,0x8496ab,7.6,2.144,side*1.535,15.36,.09,.05)
 }
 panel('carpet',0x52637a,7.6,-.073,0,15.36,.14,3.11)
 for(const x of [min,max])panel('ends',0x7c8da2,x,1.08,0,.022,2.24,3.1)
 const plane=new T.Plane()
 renderer.localClippingEnabled=true
 const state={shape:'Cutaway',side:1,axis:'x',slice:480,amount:0,layers:new Set(),hidden:new Set(),isolate:null}
 for(const name of layers)state.layers.add(name)
 state.layers.add('Electrical equipment')
 state.layers.add('Environmental equipment')
 const allowed=key=>!state.layers.has(key)
 const objects=new Map()
 const lookup=new Map()
 function register(g,key,layer,offset){
   const initial=g.userData.origin?.clone()||g.position.clone()
   if(layer==="Overhead services"||layer==="Ducts")g.traverse(m=>{if(m.material)m.material=m.material.clone()})
   objects.set(g,{key,layer,initial,offset,stowed:key.startsWith('MASK-')})
   if(!lookup.has(key))lookup.set(key,[])
   lookup.get(key).push(g)
 }
 for(const m of surfaces){
   const part=m.userData.part
   const side=part.endsWith('-1')?-1:1
   hull.add(m)
   register(m,part,part==='carpet'?'Floor':'Shell',part.startsWith('wall')?v(0,0,side*1.3):part==='carpet'?v(0,-.6,0):part==='ends'?v(0,0,0):v(0,part.startsWith('bins')?1.1:1.95,0))
 }
 for(const [key,g] of Object.entries(pairs)){
   const seat=model.nodes[key].kind==='Seats'
   register(g,key,'Furnishings',v(0,0,seat?Math.sign(g.position.z)*.48:0))
 }
 for(const [key,g] of Object.entries(equipment)){
   const n=model.systems.devices[key]
   if(n.host)register(g,key,'Entertainment equipment',v(0,0,Math.sign(model.nodes[n.host].pos[1])*.48))
   else register(g,key,'Electrical equipment',v(0,n.kind==='Zone hubs'?-.6:.76,0))
 }
 for(const g of psu.overviewUnits()){
   services.add(g)
   register(g,g.name,'Overhead services',v(0,.76,0))
   for(const part of g.children)register(part,part.name,'Overhead services',v(0,0,0))
 }
 for(const g of air.overviewUnits()){
   services.add(g)
   const n=model.air.units[g.name]
   const outlet=['Return grilles','Diffusers'].includes(n.kind)
   register(g,g.name,outlet?'Overhead services':'Environmental equipment',v(0,n.center[2]<0?-.6:n.kind==='Return grilles'?-.5:.76,0))
 }
 const segments=segmentsFor(graph.edges)
 const pipe=new T.CylinderGeometry(1,1,1,8)
 const vertical=v(0,1,0),rotation=new T.Quaternion(),matrix=new T.Matrix4()
 const routes=new Map()
 for(const [medium,[layer,color]] of Object.entries(media)){
   const items=segments.filter(s=>s.edges[0].medium===medium)
   const mesh=new T.InstancedMesh(pipe,new T.MeshBasicMaterial({color}),items.length)
   mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.userData.segments=[]
   world.add(mesh)
   routes.set(medium,{mesh,items,layer})
 }
 function offset(key){
   const g=lookup.get(key)?.[0]
   if(!g)return v(0,0,0)
   return objects.get(g.parent)?.offset||objects.get(g).offset
 }
 function vertex(p,edge,amount){
   const [x,y,z]=p
   const point=v(x,z,y)
   if(!amount)return point
   const start=offset(edge.source),end=offset(edge.target)
   const index=edge.points.indexOf(p)
   if(index===0)return point.addScaledVector(edge.boundary===edge.source?v(0,.76,0):start,amount)
   if(index===edge.points.length-1)return point.addScaledVector(edge.boundary===edge.target?v(0,.76,0):end,amount)
   if(model.systems.devices[edge.source]?.host||edge.medium==='oxygen')return point.addScaledVector(start,amount)
   if(z<0)return point.addScaledVector(v(0,-.6,0),amount)
   return point.addScaledVector(v(0,z<.5?-.5:.76,0),amount)
 }
 function routeLayout(amount){
   for(const [medium,{mesh,items,layer}] of routes){
     const visible=allowed(layer)||state.focus==='power'&&medium==='power'||state.focus==='air'&&layer==='Ducts'||state.focus==='data'&&medium==='data'||state.focus==='call'&&medium==='call'||state.focus==='oxygen'&&['oxygen','release'].includes(medium)
     mesh.visible=visible
     mesh.count=0
     if(!visible)continue
     for(const s of items){
       const e=s.edges[0]
       if(state.focus&&e.system!==state.focus&&e.secondary!==state.focus)continue
       if(state.isolate&&!s.edges.some(e=>[e.source,e.target,e.cable].some(k=>state.isolate.has(k))))continue
       if(s.edges.every(e=>state.hidden.has(e.cable||e.id)))continue
       const a=vertex(s.a,e,amount),b=vertex(s.b,e,amount)
       const direction=b.clone().sub(a)
       const radius=e.radius|| (s.edges.length>1?.016:e.cable?.012:.008)
       rotation.setFromUnitVectors(vertical,direction.clone().normalize())
       matrix.compose(a.lerp(b,.5),rotation,v(radius,direction.length(),radius))
       mesh.setMatrixAt(mesh.count,matrix)
       mesh.userData.segments[mesh.count++]=s
     }
     mesh.instanceMatrix.needsUpdate=true
     mesh.boundingSphere=null
     mesh.boundingBox=null
   }
 }
 const ambient=new T.DirectionalLight(0xd5e5ff,1.4)
 ambient.position.set(1,3,-5)
 world.add(ambient)
 const highlight=new T.Color(0x315aba)
 let selected=new Set(),preview=null
 function paint(){
   for(const [g,{key}] of objects){
     if(g.isMesh||model.psu.rows[key]&&!model.psu.rows[g.children[0]?.name])continue
     const host=model.systems.devices[key]?.host
     const on=selected.has(key)||key===preview||selected.has(host)||preview===host||selected.has(g.parent.name)||state.focus&&graph.membership.get(key)?.has(state.focus)
     const meshes=g.isMesh?[g]:g.children
     for(const m of meshes){
       if(!m.material?.emissive)continue
       m.userData.normalGlow??=m.material.emissive.clone()
       m.material.emissive.copy(m.userData.normalGlow)
       if(on)m.material.emissive.add(highlight)
     }
   }
 }
 function apply(){
   const {side,axis,slice,shape,amount}=state
   const t=slice/1000
   const station=axis==='x'?min+(max-min)*t:-1.56+3.12*t
   plane.normal.set(axis==='x'?-side:0,0,axis==='z'?-side:0)
   plane.constant=station*side
   $('#station').textContent=(axis==='x'?'X ':'Y ')+station.toFixed(2)+' m'
   $('#axis').textContent=axis==='x'?'Along cabin':'Across cabin'
   $('#spread').value=amount*100
   $('#pct').textContent=Math.round(amount*100)+'%'
   for(const b of document.querySelectorAll('[data-shape]')){
     b.classList.toggle('active',b.dataset.shape===shape)
     b.setAttribute('aria-pressed',String(b.dataset.shape===shape))
   }
   for(const [g,{key,layer,initial,offset,stowed}] of objects){
     const shell=layer==='Shell'
     const near=key.endsWith(side===1?'1':'-1')&&(side===-1||!key.endsWith('-1'))
     const cut=shape==='Cutaway'&&shell&&(near||key==='ends'||key.startsWith('roof')&&amount===0)
     const showGroup=selected.has(key)||selected.has(g.parent.name)||selected.has(g.children[0]?.name)
     const focused=state.focus&&graph.membership.get(key)?.has(state.focus)
     const contains=g.children.some(child=>graph.membership.get(child.name)?.has(state.focus))
     const obscuresSeats=shape==='Cutaway'&&layer==='Overhead services'&&g.parent===services&&Math.sign(initial.z)===side&&amount<.1
     const show=showGroup||focused||contains
     const visible=allowed(layer)||show||layer==='Electrical equipment'&&allowed('Wiring')||layer==='Environmental equipment'&&allowed('Ducts')
     const isolated=state.isolate&&!state.isolate.has(key)&&!state.isolate.has(g.parent.name)&&!g.children.some(c=>state.isolate.has(c.name))
     g.visible=visible&&!cut&&!isolated&&!state.hidden.has(key)&&(!obscuresSeats||show)&&(!stowed||show)
     if(layer==='Floor'&&(state.focus||!allowed('Wiring')&&!allowed('Furnishings')))g.visible=false
     if(state.focus&&['Furnishings','Shell','Entertainment equipment','Overhead services'].includes(layer)&&!show){
       g.visible=layer==='Shell'&&key==='carpet'&&allowed(layer)
     }
     g.position.copy(initial).addScaledVector(offset,amount)
   }
   routeLayout(amount)
   services.visible=hull.visible=true
   renderer.clippingPlanes=shape==='Sliced'?[plane]:[]
   world.updateMatrixWorld(true)
   paint()
 }
 function fit(direction=v(.38,.57,1)){
   const box=new T.Box3()
   for(const [g] of objects)if(g.visible&&g.parent.visible)box.expandByObject(g)
   for(const {mesh} of routes.values())if(mesh.visible&&mesh.count)box.expandByObject(mesh)
   if(box.isEmpty())return
   const target=box.getCenter(v(0,0,0))
   const size=box.getSize(v(0,0,0))
   if(state.shape==='Sliced'){
     const axis=state.axis
     const station=state.side*plane.constant
     const edge=state.side===1?box.min[axis]:box.max[axis]
     target[axis]=(station+edge)/2
     if(axis==='x'){
       direction=v(state.side,.38,.75)
       size.x=Math.abs(station-edge)
     }else direction=v(.34,.54,state.side)
   }
   const tan=Math.tan(cam.fov*Math.PI/360)
   const distance=Math.max((size.x*.91+size.z*.38)/(1.58*cam.aspect*tan),(size.y+size.z*.65+size.x*.31)/(1.55*tan))
   look(target,direction.normalize(),distance)
 }
 function pick(ray){
   const hits=ray.intersectObjects(surfaces.filter(g=>g.visible),false)
   // Mesh children belong to registered component groups.
   const meshes=[]
   for(const [g] of objects)if(g.visible&&g.parent.visible&&!g.isMesh)meshes.push(...g.children.filter(m=>m.isMesh&&m.visible))
   hits.push(...ray.intersectObjects(meshes,false))
   for(const {mesh} of routes.values())if(mesh.visible)hits.push(...ray.intersectObject(mesh,false))
   const hit=hits.sort((a,b)=>a.distance-b.distance).find(h=>!renderer.clippingPlanes.length||plane.distanceToPoint(h.point)>=0)
   if(!hit)return
   if(hit.object.isInstancedMesh){
     const segment=hit.object.userData.segments[hit.instanceId]
     const edge=segment.edges[0]
     state.picked=segment
     return edge.cable|| (edge.medium==='return'?edge.source:edge.target)
   }
   state.picked=null
   const entry=objects.get(hit.object)||objects.get(hit.object.parent)
   if(entry.layer!=='Shell')return entry.key
 }
 function focus(key){
   const g=lookup.get(key)?.[0]
   if(!g)return
   const box=new T.Box3().setFromObject(g)
   const p=box.getCenter(v(0,0,0))
   look(p,v(.55,.58,1).normalize(),Math.max(1.8,box.getSize(v(0,0,0)).length()*2.3))
 }
 return {state,apply,fit,pick,focus,lookup,objects,routes,show(on){
   hull.visible=services.visible=on
   for(const {mesh} of routes.values())mesh.visible=on
   if(!on)renderer.clippingPlanes=[]
 },highlight(keys){selected=new Set(keys);if(hull.visible)apply();else paint()},hover(key){preview=key;paint()}}
}
