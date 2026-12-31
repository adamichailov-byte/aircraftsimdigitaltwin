import {combine} from './mesh.js'
import {servicePath} from './psuPath.mjs'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const $=s=>document.querySelector(s)
const kinds=['vent','lamp','call','mask']
const labels=['Air vent','Reading light','Attendant call','Oxygen mask']
const V=(...v)=>new T.Vector3(...v)

export function passengerUnits(model,world,installed,air,cam,look,redraw,button,select,fitExternal){
 const {rows,parts,links}=model.psu
 const nodes={...parts,...model.air.units,...model.systems.devices,...rows}
 let visible=()=>true
 const root=new T.Group(),walk=new T.Group(),pieces={},base=new T.Group()
 world.add(root);installed.add(walk);root.visible=false
 let isolated=false
 let row,chosen,opened=true,spread=0,seatIndex=0
 const geometry=new Map()
 function mesh(g,k,make,c,x,y,z){
   if(!geometry.has(k))geometry.set(k,make())
   const m=new T.Mesh(geometry.get(k),new T.MeshStandardMaterial({color:c,roughness:.43}))
   m.position.set(x,y,z);g.add(m)
   return m
 }
 function box(g,c,x,y,z,w,h,d,r=.006){
   return mesh(g,[w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z)
 }
 function disc(g,c,x,y,z,r,h,lower=r){
   return mesh(g,'d'+[r,h,lower],()=>new T.CylinderGeometry(r,lower,h,24),c,x,y,z)
 }
 function cord(g,c,pts,r){
   const m=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),32,r,8,false),new T.MeshStandardMaterial({color:c}))
   g.add(m)
   return m
 }
 function piece(name,x=0,y=0,z=0){
   const g=new T.Group()
   g.position.set(x,y,z)
   base.add(g);pieces[name]=g
   return g
 }
 const panel=piece('panel')
 const ivory=0xe2e4e2,slate=0x394c59,steel=0x98a8b1,shadow=0x1c2c38
 box(panel,slate,0,.051,0,.748,.039,.483,.017)
 box(panel,ivory,0,.025,0,.74,.043,.472,.019)
 box(panel,0xc6d1d4,-.083,.005,0,.537,.018,.448,.009)
 box(panel,ivory,-.083,.001,0,.529,.014,.439,.007)
 box(panel,slate,.278,.003,0,.173,.019,.433)
 for(const x of [-.346,.346])for(const z of [-.217,.217]){
   disc(panel,steel,x,.004,z,.008,.011)
   disc(panel,slate,x,-.003,z,.003,.003)
 }
 for(const z of [-.205,.205]){
   box(panel,steel,0,.083,z,.716,.031,.021,.005)
   for(const x of [-.32,.187,.335])box(panel,slate,x,.10,z,.035,.021,.042)
 }
 for(const x of [-.257,-.047,.186])box(panel,steel,x,.074,0,.013,.024,.397)
 for(let i=-3;i<=3;i++)box(panel,0x536673,-.297,.001,i*.021,.065,.016,.006,.002)
 const door=piece('lid',.359,-.01)
 box(door,ivory,-.081,0,0,.162,.018,.418,.008)
 box(door,0x81929c,-.141,-.011,0,.016,.006,.058)
 for(const z of [-.16,.16])disc(door,slate,0,0,z,.009,.065).rotation.x=Math.PI/2
 box(door,slate,-.155,.013,0,.018,.021,.062)
 box(door,0xb09768,-.151,.027,0,.015,.012,.036)
 const source=piece('source',.276,.14)
 disc(source,0x648d8e,0,0,0,.046,.343).rotation.x=Math.PI/2
 for(const z of [-.13,.13]){
   disc(source,slate,0,0,z,.05,.023).rotation.x=Math.PI/2
   box(source,steel,0,-.057,z,.094,.04,.024)
 }
 const plenum=piece('plenum',-.13,.216)
 box(plenum,slate,0,0,0,.178,.114,.294,.023)
 disc(plenum,steel,0,.075,0,.055,.051)
 disc(plenum,shadow,0,.102,0,.039,.006)
 for(const z of [-.115,.115]){
   disc(plenum,steel,0,-.057,z,.04,.025)
   disc(plenum,slate,0,-.074,z,.032,.018)
 }
 for(let i=0;i<2;i++){
   const z=i?.115:-.115
   const lamp=piece('lamp'+i,.035,0,z)
   disc(lamp,slate,0,0,0,.068,.024)
   disc(lamp,steel,0,-.012,0,.061,.014,.054)
   disc(lamp,0x876b4f,0,-.022,0,.048,.008,.041)
   disc(lamp,0xffefd4,0,-.024,0,.041,.006,.037).material.emissive.set(0xd09a53)
   disc(lamp,0xebe7dd,0,-.028,0,.034,.004).material.emissive.set(0xa28452)
   disc(lamp,slate,0,.064,0,.051,.036)
   disc(lamp,steel,0,.084,0,.044,.01)
   box(lamp,shadow,0,.099,0,.042,.025,.031)
   box(lamp,0xb6a583,0,.11,0,.022,.018,.019)
   const call=piece('call'+i,.143,0,z)
   disc(call,slate,0,-.005,0,.04,.016)
   disc(call,0x91a4af,0,-.013,0,.035,.009)
   disc(call,0x1e6193,0,-.016,0,.03,.007)
   disc(call,0xfafafa,0,-.021,-.012,.005,.002)
   box(call,0xfafafa,0,-.021,.003,.011,.002,.018,.001)
   box(call,0xfafafa,0,-.021,.001,.026,.002,.004,.001)
   for(const side of [-1,1])box(call,0xfafafa,side*.004,-.021,.014,.003,.002,.011,.001)
   disc(call,0x77d4b3,.022,-.021,-.007,.003,.002)
   box(call,slate,0,.066,0,.052,.038,.05)
   box(call,steel,0,.088,0,.027,.018,.029)
   const mask=piece('mask'+i,.27,0,z)
   disc(mask,0xb69761,0,-.226,0,.019,.031)
   const contour=[[.022,.026],[.029,.014],[.046,-.009],[.058,-.033],[.062,-.042]]
   const cup=mesh(mask,'cup',()=>new T.LatheGeometry(contour.map(p=>new T.Vector2(...p)),32),0xf0ba63,0,-.268,0)
   cup.material.side=T.DoubleSide
   cup.material.transparent=true
   cup.material.opacity=.8
   const rim=mesh(mask,'rim',()=>new T.TorusGeometry(.061,.006,8,32),0xd38a3e,0,-.31,0)
   rim.rotation.x=Math.PI/2
   disc(mask,0x5b4629,0,-.244,0,.016,.004)
   cord(mask,0xf7d679,[[-.047,-.117,0],[-.04,-.103,0],[0,-.104,0]],.004)
   cord(mask,0xf7d679,[[-.047,-.226,0],[-.031,-.236,0],[0,-.228,0]],.004)
   cord(mask,0x3e505f,[[-.062,-.306,0],[-.084,-.36,.03],[-.02,-.423,.05],[.055,-.382,.04],[.062,-.306,0]],.003)
   box(mask,0xd4eaf1,-.047,-.173,0,.059,.115,.031,.014)
   box(mask,0x79aabc,-.047,-.227,0,.058,.005,.032)
 }
 const terminal=piece('terminal')
 for(const [x,z] of [[.035,0],[.143,0],[.19,.174]]){
   box(terminal,shadow,x,.092,z,.035,.035,.038)
   box(terminal,steel,x,.112,z,.023,.014,.022)
 }
 for(const [name,g] of Object.entries(pieces)){
   if(name.startsWith('mask'))continue
   combine(g,g.children.filter(m=>!m.material.emissive.getHex()))
 }
 // Reuse the air cutaway outlet geometry and the original deck anchors.
 for(const r of Object.values(rows)){
   const unit=new T.Group()
   const [x,y,z]=r.center
   unit.position.set(x,z,y)
   for(const [name,g] of Object.entries(pieces)){
     if(name==='source'||name==='plenum'||name==='terminal'||name.startsWith('mask'))continue
     const copy=g.clone()
     copy.name=keyFor(r,name)
     unit.add(copy)
   }
   walk.add(unit)
 }
 for(const g of base.children)for(const m of g.children)m.material=m.material.clone()
 root.add(base)
 for(let i=0;i<2;i++){
   const vent=air.vent(Object.values(rows)[0].seats[i].vent)
   for(const m of vent.children)m.material=m.material.clone()
   base.add(vent);pieces['vent'+i]=vent
 }
 const fill=new T.DirectionalLight(0xf7fbff,1.05)
 fill.position.set(0,-2,1)
 root.add(fill)
 // The same local profiles drive the service side and cabin routes.
 const runs=[]
 for(const kind of ['vent','lamp','call','mask','lid']){
   for(let i=0;i<(kind==='lid'?1:2);i++){
     const name=kind==='lid'?kind:kind+i
     const g=piece('run'+name)
     const points=servicePath(kind,i).map(([x,y,z])=>V(x,z,y))
     const radius={vent:.025,lamp:.005,call:.004,mask:.005,lid:.004}[kind]
     const color={vent:0x718791,lamp:0x344758,call:0x4f596b,mask:0xdeb460,lid:0x6a5e51}[kind]
     const cable=cord(g,color,points.map(p=>p.toArray()),radius)
     const pos=cable.geometry.attributes.position
     pos.setUsage(T.DynamicDrawUsage)
     const original=pos.array.slice()
     cable.userData.initial=color
     if(kind==='vent')for(const y of [.099,.126]){
       disc(g,steel,-.13,y,points[0].z,.032,.009)
     }
     if(kind==='lamp'||kind==='call'){
       const {x,z}=points.at(-1)
       box(g,steel,x,.137,z*.56,.022,.017,.012,.003)
     }
     runs.push({g,kind,i,cable,original,points,name})
   }
 }
 const routeColors={vent:0x37d3ef,lamp:0xffad43,call:0xf065bb,mask:0xffda55,lid:0xff7966}
 const delta=V(),start=V(),end=V()
 function updateRuns(){
   for(const {g,kind,i,cable,original,points,name} of runs){
     const s=i?1:-1
     start.set(0,kind==='mask'?.115*spread:0,0)
     end.set(0,-spread*.12,s*spread*.052)
     if(kind==='mask')end.y-=i?.105:.035
     if(kind==='lid')end.set(0,0,0)
     const pos=cable.geometry.attributes.position
     for(let j=0;j<pos.count;j++){
       delta.copy(start).lerp(end,Math.floor(j/9)/32)
       pos.setXYZ(j,original[j*3]+delta.x,original[j*3+1]+delta.y,original[j*3+2]+delta.z)
     }
     pos.needsUpdate=true
     cable.geometry.computeBoundingSphere()
     cable.geometry.computeBoundingBox()
     const active=chosen===g.name||kind==='mask'&&chosen===row.source||kind==='call'&&chosen==='CALL-CTRL'
     cable.material.color.set(active?routeColors[kind]:cable.userData.initial)
     g.visible&&=kind!=='mask'||opened
   }
 }
 function keyFor(r,name){
   if(name.startsWith('run'))return keyFor(r,name.slice(3))
   if(name==='plenum')return r.box
   if(name==='terminal'||name==='panel')return r.id
   if(name==='lid'||name==='source')return r[name]
   return r.seats[+name.slice(-1)][name.slice(0,-1)]
 }
 function layout(){
   for(const [name,g] of Object.entries(pieces)){
     g.name=keyFor(row,name)
     g.visible=!isolated||chosen===row.id||g.name===chosen
     if(name.startsWith('vent')){
       const [x,y,z]=nodes[g.name].center
       g.position.set(x-row.center[0],z-row.center[2],y-row.center[1])
     }
     if(name==='lid')g.rotation.z=opened?1.91:0
     if(name.startsWith('mask'))g.visible=opened
     g.visible&&=visible(name.startsWith('run')?'Rear connections':'Overhead services',g.name)
     if(name!=='panel'&&name!=='terminal'&&name!=='plenum'&&!name.startsWith('run')){
       const side=name.endsWith('0')?-1:1
       g.position.y=name==='source'?.14+.115*spread:name==='lid'?-.01-.12*spread:-spread*.12
       if(name==='lid')g.position.x=.359+.105*spread
       if(name.startsWith('mask'))g.position.y-=side>0?.105:.035
       if(/\d$/.test(name))g.position.z=side*(.115+spread*.052)
     }
     for(const m of g.children){
       m.userData.glow??=m.material.emissive.clone()
       m.material.emissive.copy(m.userData.glow)
       if(g.name===chosen&&chosen!==row.id)m.material.emissive.add(new T.Color(0x006b63))
     }
   }
   updateRuns()
   redraw()
 }
 function fit(){
   const distance=Math.max(1.34,1.46/cam.aspect)
   look(V(.03,opened?-.064:.045,0),V(.52,-.89,.68).normalize(),distance+spread*.28)
 }
 function pick(ray,walking=false){
   const hit=ray.intersectObjects((walking?walk.children:base.children).filter(g=>g.visible),true).find(h=>h.object.visible&&h.object.parent.visible)
   return walking?hit:hit?'psu:'+hit.object.parent.name:undefined
 }
 function keys(r){
   return [...kinds.flatMap(kind=>r.seats.map(s=>s[kind])),r.lid,r.source]
 }
 function link(el,key,title=nodes[key].title,r=row){
   const b=button(el,title,()=>select(r.id,false,key),chosen===key)
   b.dataset.psu=key;b.title=nodes[key].title
 }
 function path(key,type){
   const edges=type==='air'?model.air.ducts.filter(e=>e.circuit==='supply'):
     [...model.systems.links,...links].filter(e=>e.medium===type)
   const ids=[key]
   let e
   while((e=edges.find(e=>e.target===ids[0])))ids.unshift(e.source)
   while((e=edges.find(e=>e.source===ids.at(-1)))&&type==='call')ids.push(e.target)
   return ids
 }
 function draw(r,key,amount){
   if(row!==r){seatIndex=0;isolated=false}
   row=r;chosen=key||r.id;spread=amount;root.visible=true
   const index=r.seats.findIndex(s=>Object.values(s).includes(chosen))
   if(index>=0)seatIndex=index
   if(chosen.startsWith('MASK-'))opened=true
   layout()
   const n=nodes[chosen],info=$('#info'),map=$('#systemMap')
   const s=r.seats.find(s=>Object.values(s).includes(chosen))
   info.innerHTML='<h3>'+r.id+' · '+r.seats.map(s=>s.seat).join(' / ')+'</h3><h2>'+n.title+'</h2><code>'+chosen+'</code><p>'+(n.role||'Select a fitting to follow its system path. The panel serves both seats below it.')+'</p><div class="sysActions"></div>'
   const actions=info.querySelector('.sysActions')
   button(actions,isolated?'Show all':'Isolate',()=>{
     isolated=!isolated
     draw(r,chosen,spread)
   })
   button(actions,opened?'Stow masks':'Show masks',()=>{
     opened=!opened
     draw(r,chosen.startsWith('MASK-')?r.lid:chosen,spread)
   }).id='toggleMasks'
   if(s?.vent===chosen||s?.lamp===chosen){
     const dest=s.vent===chosen?s.vent:r.light
     button(actions,s.vent===chosen?'Trace ductwork':'Trace lighting',()=>{select(dest);fitExternal()}).id='psuTrace'
   }
   const list=document.createElement('div');list.className='peer fittingList'
   list.innerHTML='<h3>In this assembly</h3>'
   for(const k of keys(r))link(list,k)
   info.append(list)
   info.insertAdjacentHTML('beforeend','<details><summary>Assembly notes</summary><p>'+model.psu.basis+'</p></details>')
   map.innerHTML='<div class="mapTop"><strong>Passenger services · '+r.id.slice(4)+'</strong><div></div></div>'
   link(map.querySelector('.mapTop div'),r.id,'All services')
   function line(label,ids,cls='data'){
     const el=document.createElement('div')
     el.className='sysPath '+cls
     el.innerHTML='<strong>'+label+'</strong><div></div>'
     const chain=el.lastChild
     ids.forEach((k,i)=>{
       if(i)chain.insertAdjacentHTML('beforeend','<span>→</span>')
       if(model.systems.devices[k]||model.air.units[k]&&k!==s?.vent){
         button(chain,k,()=>{select(k);fitExternal()}).title=nodes[k].title
       }else link(chain,k,k)
     })
     map.append(el)
     chain.scrollLeft=chain.scrollWidth
   }
   if(s?.vent===chosen)line('Air',path(chosen,'air'))
   else if(s?.lamp===chosen)line('Power',path(chosen,'power'),'power')
   else if(s?.call===chosen||['ATT','CALL-CTRL'].includes(chosen)){
     line('Signal',path(r.seats[seatIndex].call,'call'))
     line('Power',path(chosen==='ATT'?'ATT':'CALL-CTRL','power'),'power')
   }else if([r.lid,r.source,'RELEASE'].includes(chosen)||s?.mask===chosen){
     line('Oxygen',path(r.seats[seatIndex].mask,'oxygen'),'airReturn')
     line('Release',path(r.lid,'release'),'power')
   }else{
     for(const seat of r.seats){
       const el=document.createElement('div');el.className='sysPath data'
       el.innerHTML='<strong>'+seat.seat+'</strong><div></div>'
       kinds.forEach((kind,i)=>link(el.lastChild,seat[kind],labels[i]))
       map.append(el)
     }
   }
   $('#status').innerHTML='26 passenger units · 52 seats <span>Illustrative assembly · CPACS seat layout</span>'
 }

 function overviewUnits(){
   return walk.children.map((unit,i)=>{
     const group=unit.clone()
     const r=Object.values(rows)[i]
     group.name=r.id
     for(const name of ['source','mask0','mask1']){
       const part=pieces[name].clone()
       part.name=keyFor(r,name)
       if(name.startsWith('mask'))part.visible=false
       group.add(part)
     }
     for(const s of r.seats){
       const vent=air.vent(s.vent)
       const p=nodes[s.vent].center
       vent.position.set(p[0]-r.center[0],p[2]-r.center[2],p[1]-r.center[1])
       group.add(vent)
     }
     return group
   })
 }
 return {root,draw,fit,pick,overviewUnits,isolate(value){isolated=value;layout()},setVisibility(fn){visible=fn},explode(v){spread=v;layout()},reset(){opened=true;isolated=false;seatIndex=0},get chosen(){return chosen}}
}
