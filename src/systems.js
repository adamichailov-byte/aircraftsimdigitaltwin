import {combine} from './mesh.js'
import {socket,screenTilt} from './seatPath.mjs'
import {systemGraph} from './systemGraph.mjs'
import {cabinGeometry} from './geometry.js'
import {passengerUnits} from './psu.js'
import {airSystem} from './air.js'
import {face,seatPair} from './interior.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const $=s=>document.querySelector(s)
const xyz=([x,y,z])=>new T.Vector3(x,z,y)

export function systems(model,groups,context,cam,look,redraw,interior,renderer,changed){
 const {devices}=model.systems
 const all=Object.values(devices)
 const world=new T.Scene(), equipment={}, pairs={}
 const detail=new Map()
 const sunlight=new T.DirectionalLight(0xfff9eb,2.1)
 sunlight.position.set(5,9,4)
 world.add(new T.HemisphereLight(0xffffff,0xa2b5c9,1.85),sunlight)
 const shell=context.clone()
 world.add(shell)
 const clone=g=>{
   const c=g.clone()
   c.children.forEach(m=>{
     m.material=m.material.clone()
     m.material.color.set(m.material.userData.initial)
   })
   return c
 }
 for(const n of Object.values(model.nodes)){
   if(!['Seats','Doors','Lavatories','Galleys'].includes(n.kind))continue
   const g=clone(groups[n.id])
   world.add(g);pairs[n.id]=g
 }
 const geometries=new Map(),deviceShapes=new Map()
 function block(g,color,x,y,z,w,h,d,r=.006){
   const k=[w,h,d,r].join()
   if(!geometries.has(k))geometries.set(k,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d))
   const mat=new T.MeshStandardMaterial({color,roughness:.58})
   const m=new T.Mesh(geometries.get(k),mat)
   m.position.set(x,y,z);g.add(m)
 }
 for(const n of all){
   const g=n.existing?clone(groups[n.id]):new T.Group()
   equipment[n.id]=g;g.name=n.id
   if(!n.existing&&!deviceShapes.has(n.kind)){
     g.position.copy(xyz(n.center))
     const [w,d,h]=n.size
     if(n.id.startsWith('IFE-')){
       block(g,0x122334,0,0,0,w,h,d,.014)
       face(g)
       block(g,0x364454,-.019,0,0,.009,.165,.27,0)
       block(g,0x18202b,.018,0,0,.004,.174,.308,0)
       for(const type of ['power','data']){
         const z=socket('IFE',type)[1]
         block(g,0x151d26,-.028,-.024,z,.016,.028,.034,0)
         block(g,type==='data'?0x7e99a9:0xbda473,-.039,-.024,z,.019,.019,.023,.003)
         block(g,0x25323e,-.045,-.024,z,.008,.013,.015,.003)
       }
       g.rotation.z=screenTilt
     }else if(n.kind==='Passenger power'){
       block(g,0x203743,0,0,0,w,h,d)
       block(g,0xa5b7be,.016,0,0,.005,.023,.06,.003)
       block(g,0x202c34,-.023,0,0,.019,.03,.053,.005)
       block(g,0xc1a46c,-.039,0,0,.016,.018,.031,.004)
       block(g,0x7297a2,.021,0,0,.002,.004,.039,.001)
       block(g,0x85b4b9,.02,0,.043,.004,.011,.005,0)
       block(g,0x0d1d28,.019,0,0,.003,.015,.049,0)
     }else{
       block(g,n.kind==='Wi-Fi'?0xf4fbfe:0x34556a,0,0,0,w,h,d,.02)
       block(g,0x0d3446,0,h/2,0,w*.78,.012,d*.54,0)
       for(let i=0;i<4;i++)block(g,0x48d4b1,(i-1.5)*w*.14,h/2+.009,0,.017,.009,.024,0)
       if(n.kind==='Seat electronics'){
         for(let k=-4;k<=4;k++)block(g,0x182535,.07,h/2+.006,k*.027,.055,.009,.009,0)
         for(const s of [-1,1]){
           block(g,0x96a9b3,0,.055,s*d/2,.304,.018,.031,0)
           for(const type of ['power','data']){
             const z=socket('output',type,s)[1]
             block(g,0x192731,w/2,.001,z,.028,.039,.035,0)
             block(g,type==='data'?0x7794a6:0xa88754,.179,0,z,.022,.018,.023,.004)
           }
         }
         for(const type of ['power','data']){
           const z=socket('input',type)[1]
           block(g,0x192731,-.156,0,z,.019,.037,.037,.004)
           block(g,type==='data'?0x7794a6:0xa88754,-.177,0,z,.026,.023,.025,.004)
         }
       }else block(g,0x61d3bf,w/2,0,0,.012,h*.22,d*.75)
     }
   }
   if(n.host){
     const template=n.kind
     if(!deviceShapes.has(template))deviceShapes.set(template,combine(g,g.children.filter(m=>!m.material.map)))
     else{
       if(n.id.startsWith('IFE-')){
         face(g)
         g.rotation.z=screenTilt
       }
       g.position.copy(xyz(n.center))
       const m=deviceShapes.get(template).clone()
       m.material=m.material.clone()
       g.add(m)
     }
   }
   g.userData.origin=g.position.clone()
   for(const m of g.children)m.userData.base=m.material.color.clone()
   world.add(g)
 }
 const installed=new T.Group()
 for(const n of all.filter(n=>n.host)){
   const g=equipment[n.id].clone()
   for(const m of g.children)m.material=m.material.clone()
   installed.add(g)
 }
 const air=airSystem(model,world,installed,pairs,cam,look,redraw,button,select)
 const psu=passengerUnits(model,world,installed,air,cam,look,redraw,button,select,fit)
 let part=null, deployed=false
 const marker=new T.Box3Helper(new T.Box3(),0x006f63)
 world.add(marker)
 const graph=systemGraph(model)
 const links=graph.edges.filter(e=>e.origin==='systems')
 const geometry=cabinGeometry(model,interior,world,installed,pairs,equipment,cam,look,renderer,graph,psu,air)
 const state=geometry.state
 const allowed=name=>!(scope==='pair'?state.seatLayers:state.localLayers)?.has(name)
 const visible=(name,key)=>!state.hidden.has(key)&&(allowed(name)||state.reveal===key)
 air.setVisibility(visible)
 psu.setVisibility(visible)
 let id='',scope='cabin',spread=0,medium='both',fan=false
 const upstream=(key,type)=>{
   const route=[]
   let e
   while((e=links.find(e=>e.target===key&&e.medium===type))){
     route.unshift(e);key=e.source
   }
   return route
 }
 function connected(key,type){
   return links.filter(e=>e.source===key&&(!type||e.medium===type))
 }
 function downstream(key,medium){
   const found=new Set(),pending=[key]
   while(pending.length){
     for(const edge of connected(pending.pop(),medium)){
       if(found.has(edge.target))continue
       found.add(edge.target)
       pending.push(edge.target)
     }
   }
   return found
 }
 function showDetail(g,close){
   if(!detail.has(g)){
     if(!close)return
     const full=new T.Group()
     full.position.copy(g.position)
     seatPair(full,true)
     detail.set(g,{full,overview:new T.Group()})
   }
   const {full,overview}=detail.get(g)
   const target=close?full:overview
   const previous=close?overview:full
   if(target.children.length){
     previous.add(...g.children)
     g.add(...target.children)
   }
 }
 function arrangeSeats(local,chosen){
   shell.visible=!local&&scope!=='trace'&&allowed('Shell')
   for(const [key,g] of Object.entries(pairs)){
     g.visible=(!local||key===chosen.host)&&visible('Furnishings',key)
     const n=model.nodes[key]
     if(n.kind==='Seats')showDetail(g,local&&key===chosen.host)
     g.position.copy(xyz(n.pos))
     if(!local&&n.kind==='Seats')g.position.z+=Math.sign(n.pos[1])*spread*.57
     for(const m of g.children){
       const layer=local?model.interior.modules[key]?.[m.userData.part]:null
       m.position.set(0,0,0)
       if(layer)m.position.fromArray(layer.explode).multiplyScalar(spread)
       if(local&&(part==='loom'||medium!=='both')&&m.userData.part==='loom'&&m.material.userData.initial===0x283746)m.position.z+=Math.sign(n.pos[1])*.075
       if(m.userData.hinged){
         const pivot=new T.Vector3(.319,.502,0)
         m.rotation.z=local&&deployed?-Math.PI/2+.115:0
         m.position.add(pivot).sub(pivot.clone().applyQuaternion(m.quaternion))
       }
       const reveal=local&&(part==='loom'||medium!=='both'||allowed('Wiring')||allowed('Data network'))
       const ghost=reveal&&['shell','trim','tray','carrier'].includes(m.userData.part)
       m.visible=!(reveal&&m.userData.part==='carrier')
       if(m.material.transparent!==ghost)m.material.needsUpdate=true
       m.material.transparent=ghost
       m.material.depthWrite=!ghost
       m.material.forceSinglePass=true
       m.material.opacity=ghost?.11:1
       m.material.emissive.set(layer&&part===m.userData.part?0x00372f:0)
       m.material.color.set(m.material.userData.initial)
       if(!local)m.material.color.lerp(new T.Color(0xb7cbd6),.14)
     }
   }
 }
 function layout(){

   const chosen=devices[id],local=scope==='pair'
   const route=['power','data'].filter(t=>medium==='both'||t===medium).flatMap(t=>fan?connected(id,t):upstream(id,t))
   if(local&&medium==='both')for(const e of links)if(devices[e.target].host===chosen.host&&!route.includes(e)&&(medium==='both'||medium===e.medium))route.push(e)
   if(local)for(let i=route.length-1;i>=0;i--){
     if(devices[route[i].target].host!==chosen.host)route.splice(i,1)
   }
   const lit=new Set([id,...route.flatMap(e=>[e.source,e.target])])
   const dependents=new Set()
   if(fan)for(const type of ['power','data']){
     if(medium!=='both'&&type!==medium)continue
     for(const target of downstream(id,type)){
       lit.add(target)
       dependents.add(target)
     }
   }
   arrangeSeats(local,chosen)
   if(scope==='trace')for(const [key,g] of Object.entries(pairs))g.visible&&=all.some(n=>n.host===key&&lit.has(n.id))
   for(const n of all){
     const g=equipment[n.id],p=g.position
     g.visible=(local?n.host===chosen.host:scope!=='trace'||lit.has(n.id))&&visible('Entertainment equipment',n.id)
     p.copy(g.userData.origin)
     const diff=new T.Vector3()
     if(n.host){
       if(!local)p.z+=Math.sign(p.z)*spread*.57
       if(n.id.startsWith('IFE-'))diff.set(.49,.23,0)
       else if(n.kind==='Passenger power')diff.set(.36,-.04,0)
       else diff.set(.18,-.36,0)
       if(!local)diff.multiplyScalar(.56)
     }else if(!local){
       diff.y=n.kind==='Zone hubs'?-.48:n.kind==='Wi-Fi'?1.24:.73
     }

     p.addScaledVector(diff,spread)

     for(const m of g.children){
       m.material.color.copy(m.userData.base)
       if(!local&&!lit.has(n.id))m.material.color.lerp(new T.Color(0x94aebb),.48)
       if(dependents.has(n.id))m.material.color.lerp(new T.Color(0x008e83),.74)
       m.material.emissive.set(n.id===id?0x003c34:lit.has(n.id)?0x0c161a:0)
     }
   }
   geometry.inspect(route,local?chosen.host:null,spread,medium,part,allowed)
   marker.visible=(!part||!local)&&equipment[id].visible
   marker.box.setFromObject(equipment[id]).expandByScalar(local?.013:.046)
   redraw()
 }
 function fit(){
   if(!id)return geometry.fit()
   if(psu.root.visible)return psu.fit()
   if(air.root.visible)return air.fit()
   const n=devices[id],pair=scope==='pair'
   if(pair){
     const target=pairs[n.host].position.clone().add(new T.Vector3(.15,.54,0))
     look(target,new T.Vector3(1,.34,.63).normalize(),3.05/Math.min(1,cam.aspect))
   }else{
     const t=Math.tan(cam.fov*Math.PI/360)
     look(new T.Vector3(7.4,1,0),new T.Vector3(.38,1,.86).normalize(),Math.max(8.7/(cam.aspect*t)+2,4.6/t+1))
   }
 }
 function pick(ray){
   if(!id)return geometry.pick(ray)
   if(psu.root.visible)return psu.pick(ray)
   if(air.root.visible)return air.pick(ray)
   const hits=ray.intersectObjects([...Object.values(equipment),...Object.values(pairs)].filter(g=>g.visible),true)
   const wire=geometry.pickRoute(ray)
   const hit=hits.find(h=>h.object.visible&&h.object.material.opacity>.15)
   if(wire&&(!hit||wire.distance<hit.distance))return scope==='pair'?'part:loom':wire.key
   if(!hit)return
   const key=hit.object.parent.name
   if(scope==='pair'&&hit.object.userData.part)return 'part:'+hit.object.userData.part
   if(devices[key])return key
   const screens=all.filter(n=>n.host===key&&n.id.startsWith('IFE-'))
   return screens.sort((a,b)=>Math.abs(a.center[1]-hit.point.z)-Math.abs(b.center[1]-hit.point.z))[0]?.id
 }
 function button(parent,text,fn,active=false){
   const b=document.createElement('button')
   b.textContent=text;b.onclick=fn;b.classList.toggle('active',active);parent.append(b)
   return b
 }
 function deviceButton(parent,key,label){
   const b=button(parent,label||graph.nodes[key].title,()=>select(key),key===id)
   b.dataset.device=key;b.title=key
   return b
 }
 function select(key,zoom=false,component){
   if(key&&model.psu.parts[key]?.row)return select(model.psu.parts[key].row,zoom,key)
   if(key===''){
     id='';scope='cabin';spread=0;part=null;fan=false;deployed=false
     draw();fit();return
   }
   if(model.nodes[key]&&!devices[key])return changed(key)
   if(!id&&model.psu.rows[key])component=component||key
   if(key===undefined)return
   if(key?.startsWith('psu:'))return select(id,zoom,key.slice(4))
   if(model.psu.rows[key]){
     const entering=!psu.root.visible
     if(entering){
       scope='cabin';part=null;deployed=false;spread=.23;psu.reset()
     }
     id=key;draw(component||key)
     if(entering||zoom)fit()
     $('#info').scrollTop=0
     return
   }
   if(key?.startsWith('part:')){
     part=key.slice(5);draw();return
   }
   if(model.air.units[key]){
     if(!air.root.visible){scope='cabin';spread=.25;part=null;deployed=false; air.reset()}
     id=key;draw()
     if(zoom)air.focus()
     $('#info').scrollTop=0
     return
   }
   if(!devices[key]){
     const edge=graph.edges.find(e=>e.target===key||e.source===key)
     if(edge&&model.psu.parts[key]){
       const r=model.psu.rows[model.psu.parts[key].row]||model.psu.rows['PSU-7L']
       return select(r.id,false,key)
     }
     return
   }
   part=null
   const moved=scope==='pair'&&devices[key].host!==devices[id].host
   id=key;fan=false;medium='both'
   if(scope==='pair'&&!devices[id].host)scope='cabin'
   if(moved)deployed=false
   if(zoom&&devices[id].host){scope='pair';spread=.8}
   draw()
   if(moved||zoom)fit()
   $('#info').scrollTop=0
 }
 function draw(component){
   geometry.show(!id)
   if(!id){
     spread=geometry.state.amount
     psu.root.visible=air.root.visible=marker.visible=shell.visible=false
     arrangeSeats(false)
     shell.visible=false
     for(const g of Object.values(equipment))for(const m of g.children){
       m.material.color.copy(m.userData.base);m.material.emissive.set(0)
     }
     $('#info').replaceChildren()
     $('#systemMap').replaceChildren()
     $('#scopeSelect').value=''
     $('#sysScope').textContent='Cabin'
     geometry.apply()
     redraw()
     return
   }
   drawSelection(component)
 }
 function drawSelection(component){
   const service=model.psu.rows[id]
   const environmental=!!model.air.units[id]
   const preset=service?'PSU-7L':environmental?'VENT-7A':id
   const picker=$('#scopeSelect')
   picker.value=Array.from(picker.options).some(o=>o.value===preset)?preset:''
   $('#spread').value=Math.round(spread*100)
   $('#pct').textContent=$('#spread').value+'%'
   psu.root.visible=!!service
   if(service){
     scope='cabin'
     arrangeSeats(false)
     air.root.visible=shell.visible=marker.visible=false
     for(const g of [...Object.values(equipment),...Object.values(pairs)])g.visible=false
     $('#sysScope').textContent='PSU'
     return psu.draw(service,component||psu.chosen,spread)
   }
   if(environmental){
     scope='cabin'
     if(!air.root.visible){
       // Restore the seat assemblies before entering the air cutaway.
       arrangeSeats(false)
     }
     shell.visible=marker.visible=false
     for(const g of Object.values(equipment))g.visible=false
     $('#sysScope').textContent='Air'
     return air.draw(id,spread)
   }
   air.root.visible=false
   const n=devices[id],info=$('#info'),panel=$('#systemMap')
   const outputs=connected(id)
   info.innerHTML='<h3>'+n.kind+'</h3><h2>'+n.title+'</h2><code>'+id+'</code><p>'+n.role+'</p><div class="sysActions"></div><hr><h3>Physical location</h3><code>'+(n.host||'Main deck')+'</code><p>Deck XYZ · '+n.center.map(v=>v.toFixed(2)).join(' / ')+' m</p>'
   const actions=info.querySelector('.sysActions')
   const serviceRow=Object.values(model.psu.rows).find(r=>r.light===id||r.host===n.host)
   if(serviceRow)button(actions,'Passenger unit',()=>select(serviceRow.id))
   const connectionRows=document.createElement('div')
   connectionRows.className='traceRows'
   connectionRows.innerHTML='<h3>Connections</h3>'
   const trace=type=>{
     medium=type
     fan=false
     if(scope!=='pair')scope=type==='both'?'cabin':'trace'
     draw()
     document.body.classList.toggle('paths',type!=='both')
     $('#connections').setAttribute('aria-expanded',String(type!=='both'))
     $('#connections').textContent=type==='both'?'Connections':'Close connections'
   }
   for(const type of ['power','data']){
     if(!connected(id,type).length&&!upstream(id,type).length)continue
     const b=button(connectionRows,type==='power'?'Electrical power':'Wired data',()=>trace(type))
     b.style.setProperty('--route',type==='power'?'#ffad43':'#569eff')
     b.setAttribute('aria-pressed',String(medium===type))
   }
   if(medium!=='both')button(connectionRows,'Clear trace',()=>trace('both')).className='clearTrace'
   actions.after(connectionRows)
   if(id==='PDU'){
     const detail=document.createElement('details')
     detail.innerHTML='<summary>Power distribution branches</summary>'
     for(const e of graph.edges.filter(e=>e.source===id&&e.medium==='power')){
       const branch=document.createElement('details')
       branch.innerHTML='<summary>'+graph.nodes[e.target].title+'</summary>'
       const leaves=graph.edges.filter(link=>link.source===e.target&&link.medium==='power')
       deviceButton(branch,e.target)
       for(const leaf of leaves)deviceButton(branch,leaf.target)
       detail.append(branch)
     }
     info.append(detail)
   }
   if(n.host){
     button(actions,scope==='pair'?'Back to cabin':'Explode seat pair',()=>{
       part=null;deployed=false;scope=scope==='pair'?'cabin':'pair';spread=scope==='pair'?.86:.25;draw();fit()
     }).id='explodePair'
   }
   button(actions,scope==='trace'?'Show cabin':'Isolate path',()=>{
     scope=scope==='trace'?'cabin':'trace';draw();fit()
   })
   if(outputs.length)button(actions,fan?'Show sources':'Trace dependents',()=>{
     fan=!fan;scope='trace';draw();fit()
   },fan)
   if(fan){
     const targets=new Set()
     for(const type of ['power','data'])if(medium==='both'||type===medium)
       for(const key of downstream(id,type))targets.add(key)
     const counts={}
     for(const key of targets){
       const item=devices[key]
       const kind=key.startsWith('IFE-')?'Displays':key.startsWith('USB-')?'USB-C outlets':item.kind
       counts[kind]=(counts[kind]||0)+1
     }
     info.insertAdjacentHTML('beforeend','<hr><h3>Downstream · '+targets.size+'</h3><dl id="dependents">'+Object.entries(counts).map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl><p>Teal shows all downstream devices. Lines show the first hop. Counts follow the selected path type.</p>')
   }
   if(n.host){
     if(scope==='pair'){
       const layers=document.createElement('div')
       layers.className='peer';layers.id='layers'
       layers.innerHTML='<h3>Physical assemblies</h3>'
       button(actions,deployed?'Stow trays':'Lower trays',()=>{
         deployed=!deployed;part=null;draw()
       },deployed).id='toggleTrays'
       const parts=model.interior.modules[n.host]
       for(const [name,p] of Object.entries(parts))button(layers,p.name,()=>{part=part===name?null:name;draw()},part===name)
       if(part){
         const item=parts[part]
         layers.insertAdjacentHTML('beforeend','<p><code>'+item.id+'</code><br>'+item.description+'</p>')
         for(const key of item.devices)deviceButton(layers,key)
       }
       info.append(layers)
     }
     const host=document.createElement('div');host.className='peer'
     host.innerHTML='<h3>On this seat pair</h3>'
     for(const v of all.filter(d=>d.host===n.host))deviceButton(host,v.id)
     info.append(host)
   }
   if(outputs.length){
     const out=document.createElement('div');out.className='peer';out.innerHTML='<hr><h3>Direct connections</h3>'
     for(const key of new Set(outputs.map(e=>e.target)))deviceButton(out,key)
     info.append(out)
   }
   info.insertAdjacentHTML('beforeend','<details><summary>Model basis</summary><p>Illustrative routes on the CPACS layout. Screen codes identify backrests.</p></details>')
   panel.innerHTML='<div class="mapTop"><strong>'+(fan?'Direct outputs':'System paths')+'</strong><div></div></div>'
   const tabs=panel.querySelector('.mapTop div')
   for(const type of ['both','power','data'])button(tabs,type==='both'?'Both':type==='power'?'Power':'Data',()=>{medium=type;draw()},medium===type)
   for(const type of ['power','data']){
     const row=document.createElement('div');row.className='sysPath '+type
     if(medium!=='both'&&medium!==type)continue
     row.innerHTML='<strong>'+(type==='power'?'Power':'Data')+'</strong>'
     const chain=document.createElement('div');row.append(chain)
     const edges=fan?connected(id,type):upstream(id,type)
     if(edges.length){
       const keys=fan?edges.map(e=>e.target):[edges[0].source,...edges.map(e=>e.target)]
       keys.forEach((key,i)=>{
         if(i&&!fan)chain.insertAdjacentHTML('beforeend','<span>→</span>')
         deviceButton(chain,key,key)
       })
     }else chain.innerHTML='<small>'+(fan?'No direct outputs':type==='power'?'Cabin supply boundary':id==='MEDIA'?'Local content source':'No data interface modelled')+'</small>'
     panel.append(row)
   }
   $('#sysScope').textContent=scope==='pair'?'Seat pair':scope==='trace'?'Path':'Cabin'
   $('#status').innerHTML=all.length+' devices &nbsp; / &nbsp; '+links.length+' power and data links <span>Illustrative systems · CPACS seat layout</span>'
   layout()
 }
 function enter(){
   $('#spread').oninput=e=>{spread=+e.target.value/100;$('#pct').textContent=e.target.value+'%'; !id?(geometry.state.amount=spread,geometry.apply(),redraw()):psu.root.visible?psu.explode(spread):air.root.visible?air.explode(spread):layout()}
   $('#sysFit').onclick=fit
   $('#sysReset').onclick=()=>{ scope='cabin';spread=0;air.reset();select(id,false,psu.chosen);fit()}
   $('#scopeSelect').onchange=e=>{
     scope='cabin';spread=.25;air.reset();psu.reset();select(e.target.value);fit()
   }
   draw();fit()
 }
 return {world,installed,pick,select,enter,fit,geometry,graph,
   diagramPath(type,expand){
     if(psu.root.visible)return psu.isolate(expand)
     if(air.root.visible)return air.isolate(expand)
     if(!devices[id])return
     medium=type
     fan=false
     scope=expand?'trace':'cabin'
     layout()
   },
   layers(){
     if(psu.root.visible)return ['Overhead services','Rear connections']
     if(air.root.visible)return ['Furnishings','Air equipment','Ducts']
     return [...(scope==='pair'?[]:['Shell']),'Furnishings','Entertainment equipment','Wiring','Data network']
   },
   applyLayers(){
     if(!id)geometry.apply()
     else if(air.root.visible)air.explode(spread)
     else if(psu.root.visible)psu.explode(spread)
     else layout()
     redraw()
   },
   highlight(ids){
     const selected=new Set(ids)
     for(const g of [...Object.values(equipment),...Object.values(pairs),...air.root.children,...psu.root.children[0].children]){
       if(g.visible)for(const m of g.children)if(m.material?.emissive)m.material.emissive.set(selected.has(g.name)?0x31569c:0)
     }
   },
   snapshot(){return {scope,part,medium,fan,deployed,spread}},
   restore(saved){
     if(!devices[id])return
     ;({scope,part,medium,fan,deployed,spread}=saved)
     draw()
   },
   get isPSU(){return psu.root.visible},get id(){return id},get component(){return psu.root.visible?psu.chosen:part?model.interior.modules[devices[id].host][part].id:id},get scope(){return scope},
   focus(){
     if(psu.root.visible)return psu.fit()
     if(air.root.visible)air.focus()
     else if(scope==='pair'&&part==='loom'){
       const pos=pairs[devices[id].host].position.clone().add(new T.Vector3(.08,.44,0))
       look(pos,new T.Vector3(.8,.24,1).normalize(),2.85/Math.min(1,cam.aspect))
     }else if(devices[id])look(equipment[id].position,new T.Vector3(1,.6,1).normalize(),2.25)
     else fit()
   },
   walkPick:ray=>{
   const a=air.pick(ray,true),b=psu.pick(ray,true)
   return a&&(!b||a.distance<b.distance)?a:b
 },label:key=>key?.startsWith("psu:")?(model.psu.parts[key.slice(4)]||model.psu.rows[key.slice(4)]||model.air.units[key.slice(4)])?.title:model.psu.parts[key]?.title||model.psu.rows[key]?.title||model.air.units[key]?.title||devices[key]?.title||model.interior.modules[devices[id]?.host]?.[key?.slice(5)]?.name}
}
