import * as T from 'three'
import {panelLight} from './finishes.js'
import {radius as jacket} from './seatPath.mjs'
import {media,layers,segmentsFor} from './systemGraph.mjs'
const $=s=>document.querySelector(s)
const v=(x,y,z)=>new T.Vector3(x,y,z)

export function cabinGeometry(model,interior,world,installed,pairs,equipment,cam,look,renderer,graph,psu,air){
 const hull=new T.Group(),services=new T.Group()
 world.add(hull,services)
 const surfaces=[]
 const min=-.08,max=15.28
 for(const group of interior.children){
   if(group===installed)continue
   for(const m of group.children){
     const copy=m.clone()
     copy.material=m.material.clone()
     const part=m.userData.part
     if(m.material.isMeshStandardMaterial&&(/^(wall|bins|roof)/.test(part)||m.material.userData.initial===0x203257))panelLight(copy.material,part)
     copy.material.side=T.DoubleSide
     surfaces.push(copy)
   }
 }
 const plane=new T.Plane()
 renderer.localClippingEnabled=true
 const state={shape:'Cutaway',side:1,axis:'x',slice:480,amount:0,layers:new Set(),hidden:new Set(),isolate:null}
 for(const name of layers)state.layers.add(name)
 state.layers.add('Electrical equipment')
 state.layers.add('Environmental equipment')
 state.systems=new Set()
 const systemLayers=new Set(['Shell','Floor','Furnishings'])
 const hiddenLayers=()=>state.systems.size?systemLayers:state.layers
 const allowed=key=>!hiddenLayers().has(key)
 const belongs=key=>{
   const membership=graph.membership.get(key)
   if(!membership)return false
   for(const system of state.systems)if(membership.has(system))return true
   return false
 }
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
 const pipe=new T.CylinderGeometry(1,1,1,6)
 const vertical=v(0,1,0),rotation=new T.Quaternion(),matrix=new T.Matrix4()
 const routes=new Map()
 for(const [medium,[layer,color]] of Object.entries(media)){
   const items=segments.filter(s=>s.edges[0].medium===medium)
   const mesh=new T.InstancedMesh(pipe,new T.MeshBasicMaterial({color:0xffffff}),items.length+items.filter(s=>s.section?.flex).length)
   mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.userData.segments=[]
   world.add(mesh)
   routes.set(medium,{mesh,items,layer})
 }
 const zero=v(0,0,0),deck=v(0,-.6,0)
 function offset(key){
   const g=lookup.get(key)?.[0]
   return g?(objects.get(g.parent)?.offset||objects.get(g).offset):zero
 }
 function vertex(p,edge,amount){
   const [x,y,z]=p
   const point=v(x,z,y)
   if(!amount)return point
   const index=edge.points.indexOf(p)
   if(index===0)return point.addScaledVector(edge.boundary===edge.source?v(0,.76,0):offset(edge.source),amount)
   if(index===edge.points.length-1)return point.addScaledVector(edge.boundary===edge.target?v(0,.76,0):offset(edge.target),amount)
   if(edge.service)return point.addScaledVector(offset(edge.service.host),amount)
   if(z<0)return point.addScaledVector(deck,amount)
   return point.addScaledVector(v(0,z<.5?-.5:.76,0),amount)
 }
 const guides=new T.InstancedMesh(pipe,new T.MeshBasicMaterial({color:0x93bac8,transparent:true,opacity:.39,depthWrite:false}),segments.length)
 guides.frustumCulled=false
 guides.visible=false
 world.add(guides)
 const neutral=new T.Color(0x293540),blue=new T.Color(0x425d6c)
 const joints=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0xffffff}),segments.length)
 joints.frustumCulled=false
 joints.visible=false
 world.add(joints)
 const stub=new T.Vector3()
 function joint(p,r,color){
   matrix.makeScale(r,r,r).setPosition(p)
   joints.setMatrixAt(joints.count,matrix)
   joints.setColorAt(joints.count++,color)
 }
 const origin=v(0,0,0),delta=v(0,0,0),mid=v(0,0,0)
 function place(mesh,a,b,radius){
   delta.subVectors(b,a)
   const length=delta.length()
   if(length<1e-7)return false
   rotation.setFromUnitVectors(vertical,delta.divideScalar(length))
   matrix.compose(mid.copy(a).lerp(b,.5),rotation,origin.set(radius,length,radius))
   mesh.setMatrixAt(mesh.count++,matrix)
   return true
 }
 function routeLayout(amount,inspection){
   guides.count=0
   joints.count=0
   const {host,selected,filter,part,enabled}=inspection||{}
   const shifts=new Map()
   function movement(e,owner){
     const key=owner==='frame'||owner==='shell'?e.physical.host:owner
     if(!inspection)return (owner==='deck'?deck:offset(key)).clone().multiplyScalar(amount)
     if(owner==='deck')return zero
     const object=pairs[key]||equipment[key]
     const shift=object.position.clone().sub(objects.get(object).initial)
     if(host&&key===host)shift.addScaledVector(v(...model.interior.modules[host][owner].explode),amount)
     return shift
   }
   for(const [medium,{mesh,items,layer}] of routes){
     const active=inspection?enabled(layer)||filter!=='both'||part==='loom':allowed(layer)
     mesh.count=0
     const tint=new T.Color(media[medium][1])
     for(const s of items){
       if(!active&&!s.section)continue
       const eligible=s.edges.filter(e=>{
         if(state.hidden.has(e.cable||e.id)||state.hidden.has(e.source)||state.hidden.has(e.target))return false
         if(e.service?.kind==='mask'&&!lookup.get(e.target)?.[0]?.visible)return false
         if(e.physical&&state.hidden.has(e.physical.host))return false
         if(inspection){
           if(host&&e.physical?.host!==host)return false
           if(!selected.has(e)&&!(s.section&&host))return false
           if(s.section&&host&&s.section.owner==='deck')return false
           return true
         }
         if(state.systems.size&&!state.systems.has(e.system)&&!state.systems.has(e.secondary))return false
         if(state.isolate&&![e.source,e.target,e.cable].some(k=>state.isolate.has(k)))return false
         return true
       })
       if(!eligible.length)continue
       const e=eligible[0],section=s.section
       const colored=active&&(!inspection||selected.has(e))
       if(!colored&&(!section||section.owner==='deck'||!pairs[e.physical.host].visible||!inspection&&state.systems.size))continue
       let a,b
       if(section){
         if(!shifts.has(e))shifts.set(e,new Map())
         const owners=shifts.get(e)
         const point=(p,key)=>{
           if(!owners.has(key))owners.set(key,movement(e,key))
           return v(p[0],p[2],p[1]).add(owners.get(key))
         }
         a=point(s.a,section.owner)
         b=point(s.b,section.flex||section.owner)
       }else{
         a=vertex(s.a,e,inspection?0:amount)
         b=vertex(s.b,e,inspection?0:amount)
         if(inspection){
           if(s.a===e.points[0]&&equipment[e.source])a.add(equipment[e.source].position).sub(equipment[e.source].userData.origin)
           if(s.b===e.points.at(-1)&&equipment[e.target])b.add(equipment[e.target].position).sub(equipment[e.target].userData.origin)
         }
       }
       if(section?.flex&&amount&&a.distanceTo(b)>.072){
         const step=stub.subVectors(b,a).setLength(.009)
         const left=a.clone().add(step),right=b.clone().sub(step)
         place(guides,left,right,.0016)
         for(const [p,q] of [[a,left],[right,b]]){
           place(mesh,p,q,.006)
           const index=mesh.count-1
           mesh.setColorAt(index,colored?tint:neutral)
           mesh.userData.segments[index]={...s,a:p===a?s.a:null,b:q===b?s.b:null,edges:eligible}
         }
         continue
       }
       const radius=section?(colored?(host?.005:eligible.length>1?.014:.009):jacket):e.radius||(eligible.length>1?.016:e.cable?.012:.008)
       if(!place(mesh,a,b,radius))continue
       const index=mesh.count-1
       const shade=colored?tint:medium==='data'?blue:neutral
       mesh.setColorAt(index,shade)
       if(host&&s.b!==e.points.at(-1))joint(b,radius,shade)
       mesh.userData.segments[index]=eligible.length===s.edges.length?s:{...s,edges:eligible}
     }
     mesh.visible=mesh.count>0
     mesh.userData.colored=active
     mesh.instanceMatrix.needsUpdate=true
     if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
     mesh.boundingSphere=null
     mesh.boundingBox=null
   }
   joints.visible=joints.count>0
   if(joints.visible){
     joints.instanceMatrix.needsUpdate=true
     joints.instanceColor.needsUpdate=true
   }
   guides.visible=guides.count>0
   guides.instanceMatrix.needsUpdate=true
 }
 const ambient=new T.DirectionalLight(0xd5e5ff,1.4)
 ambient.position.set(1,3,-5)
 world.add(ambient)
 const highlight=new T.Color(0x14345a)
 let selected=new Set(),preview=null
 function paint(){
   for(const [g,{key}] of objects){
     if(g.isMesh||model.psu.rows[key]&&!g.children[0]?.isMesh)continue
     const host=model.systems.devices[key]?.host
     const on=selected.has(key)||key===preview||selected.has(host)||preview===host||selected.has(g.parent.name)||belongs(key)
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
   const station=axis==='x'?min+(max-min)*t:-1.55-1.3*amount+(3.1+2.6*amount)*t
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
     const cut=shape==='Cutaway'&&shell&&!key.startsWith('wallSill')&&(near||key==='ends'||key.startsWith('roof'))
     const showGroup=selected.has(key)||selected.has(g.parent.name)||selected.has(g.children[0]?.name)
     const focused=belongs(key)
     const contains=g.children.some(child=>belongs(child.name))
     const obscuresSeats=shape==='Cutaway'&&layer==='Overhead services'&&g.parent===services&&Math.sign(initial.z)===side
     const show=showGroup||focused||contains
     const filtered=state.systems.size>0
     const equipmentLayer=['Electrical equipment','Entertainment equipment','Environmental equipment','Overhead services'].includes(layer)
     const visible=filtered?
       allowed(layer)&&(!equipmentLayer||show):
       allowed(layer)||show||layer==='Electrical equipment'&&allowed('Wiring')||layer==='Environmental equipment'&&allowed('Ducts')
     const isolated=state.isolate&&!state.isolate.has(key)&&!state.isolate.has(g.parent.name)&&!g.children.some(c=>state.isolate.has(c.name))
     g.visible=visible&&!cut&&!isolated&&!state.hidden.has(key)&&(!obscuresSeats||show)&&(!stowed||show)
     if(layer==='Floor'&&!filtered&&!allowed('Wiring')&&!allowed('Furnishings'))g.visible=false
     g.position.copy(initial).addScaledVector(offset,amount)
   }
   routeLayout(amount)
   services.visible=hull.visible=true
   renderer.clippingPlanes=shape==='Sliced'?[plane]:[]
   world.updateMatrixWorld(true)
   paint()
 }
 function fit(direction=v(.46,.54,1)){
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
 function pickRoute(ray){
   const hits=[]
   for(const {mesh} of routes.values())if(mesh.visible&&mesh.userData.colored)hits.push(...ray.intersectObject(mesh,false))
   const hit=hits.sort((a,b)=>a.distance-b.distance)[0]
   if(!hit)return
   const segment=hit.object.userData.segments[hit.instanceId]
   const edge=segment.edges.find(e=>selected.has(e.source)||selected.has(e.target))||segment.edges[0]
   return {distance:hit.distance,key:edge.cable||edge.target}
 }
 function pick(ray){
   const hits=ray.intersectObjects(surfaces.filter(g=>g.visible&&g.parent.visible),false)
   // Mesh children belong to registered component groups.
   const meshes=[]
   for(const [g] of objects)if(g.visible&&g.parent.visible&&!g.isMesh)meshes.push(...g.children.filter(m=>m.isMesh&&m.visible))
   hits.push(...ray.intersectObjects(meshes,false))
   for(const {mesh} of routes.values())if(mesh.visible&&mesh.userData.colored)hits.push(...ray.intersectObject(mesh,false))
   const hit=hits.sort((a,b)=>a.distance-b.distance).find(h=>!renderer.clippingPlanes.length||plane.distanceToPoint(h.point)>=0)
   if(!hit)return
   if(hit.object.isInstancedMesh){
     const segment=hit.object.userData.segments[hit.instanceId]
     const edge=segment.edges.find(e=>selected.has(e.source)||selected.has(e.target)||selected.has(e.cable))||segment.edges[0]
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
 return {state,hiddenLayers,apply,fit,pick,pickRoute,focus,lookup,objects,routes,guides,
   inspect(edges,host,amount,filter,part,enabled){
     routeLayout(amount,{selected:new Set(edges),host,filter,part,enabled})
   },show(on){
   hull.visible=services.visible=on
   guides.visible=joints.visible=false
   for(const {mesh} of routes.values())mesh.visible=on
   if(!on)renderer.clippingPlanes=[]
 },highlight(keys){selected=new Set(keys);if(hull.visible)apply();else paint()},hover(key){preview=key;paint()}}
}
