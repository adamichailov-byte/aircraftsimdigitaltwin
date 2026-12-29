import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const $=s=>document.querySelector(s)
const kinds=['vent','lamp','call','mask']
const labels=['Air vent','Reading light','Attendant call','Oxygen mask']
const V=(...v)=>new T.Vector3(...v)

export function passengerUnits(model,world,installed,air,cam,look,redraw,button,select,fitExternal){
 const {rows,parts,links}=model.psu
 const nodes={...parts,...model.air.units,...model.systems.devices,...rows}
 const root=new T.Group(),walk=new T.Group(),pieces={},base=new T.Group()
 world.add(root);installed.add(walk);root.visible=false
 let row,chosen,opened=true,spread=0,filter='',rear=false,seatIndex=0
 const geometry=new Map()
 function mesh(g,k,make,c,x,y,z){
   if(!geometry.has(k))geometry.set(k,make())
   const m=new T.Mesh(geometry.get(k),new T.MeshStandardMaterial({color:c,roughness:.43}))
   m.position.set(x,y,z);g.add(m)
   return m
 }
 function box(g,c,x,y,z,w,h,d,r=.006){
   return mesh(g,[w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
 }
 function disc(g,c,x,y,z,r,h,lower=r){
   return mesh(g,'d'+[r,h,lower],()=>new T.CylinderGeometry(r,lower,h,36),c,x,y,z)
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
 box(panel,0x718698,0,.049,0,.74,.072,.475,.022)
 box(panel,0xe0e9ee,0,.023,0,.736,.039,.468,.016)
 box(panel,0x546879,.278,.002,0,.172,.018,.428)
 for(const x of [-.346,.346])for(const z of [-.217,.217])disc(panel,0x657483,x,.003,z,.005,.005)
 for(let i=-3;i<=3;i++)box(panel,0x536673,-.297,.002,i*.021,.065,.008,.006,.002)
 const door=piece('lid',.359,-.01)
 box(door,0xe7edf0,-.081,0,0,.162,.018,.418)
 box(door,0x81929c,-.141,-.011,0,.016,.006,.058)
 for(const z of [-.16,.16])disc(door,0x526475,0,0,z,.009,.065).rotation.x=Math.PI/2
 const source=piece('source',.276,.14)
 disc(source,0x648d8e,0,0,0,.046,.343).rotation.x=Math.PI/2
 for(const z of [-.13,.13])disc(source,0x263f55,0,0,z,.05,.023).rotation.x=Math.PI/2
 for(let i=0;i<2;i++){
   const z=i?.115:-.115
   const lamp=piece('lamp'+i,.035,0,z)
   disc(lamp,0x384e62,0,0,0,.068,.023)
   disc(lamp,0xb4c1c9,0,-.013,0,.059,.014,.052)
   disc(lamp,0x785d36,0,-.021,0,.046,.006)
   disc(lamp,0xffedb5,0,-.027,0,.041,.011,.036).material.emissive.set(0xffbd54)
   for(let j=0;j<6;j++)disc(lamp,0xfff1be,.026*Math.sin(j*Math.PI/3),-.033,.026*Math.cos(j*Math.PI/3),.006,.002)
   const call=piece('call'+i,.143,0,z)
   disc(call,0x536a7b,0,0,0,.037,.016)
   disc(call,0x146caa,0,-.011,0,.031,.012)
   // Raised bell icon on each blue switch.
   disc(call,0xffffff,0,-.018,0,.012,.002)
   box(call,0xffffff,0,-.019,.006,.023,.003,.013,.001)
   box(call,0xffffff,0,-.019,.013,.033,.003,.004,.001)
   disc(call,0xffffff,0,-.019,.018,.003,.003)
   for(const m of call.children.slice(2))m.position.z*=-1
   const mask=piece('mask'+i,.27,0,z)
   cord(mask,0xe4a325,[[0,0,0],[-.025,-.046,0],[.019,-.14,.008],[0,-.22,0]],.005)
   disc(mask,0xffb62b,0,-.226,0,.019,.031)
   const cup=mesh(mask,'cup',()=>new T.CylinderGeometry(.023,.065,.057,36,1,true),0xffd34b,0,-.267,0)
   cup.material.side=T.DoubleSide
   const rim=mesh(mask,'rim',()=>new T.TorusGeometry(.062,.007,10,40),0xf39421,0,-.297,0)
   rim.rotation.x=Math.PI/2
   disc(mask,0x5b4629,0,-.244,0,.016,.004)
   cord(mask,0xf7d679,[[-.047,-.117,0],[-.04,-.103,0],[0,-.104,0]],.004)
   cord(mask,0xf7d679,[[-.047,-.226,0],[-.031,-.236,0],[0,-.228,0]],.004)
   cord(mask,0x3e505f,[[-.062,-.294,0],[-.055,-.36,.008],[.055,-.36,.008],[.062,-.294,0]],.003)
   box(mask,0xd4eaf1,-.047,-.173,0,.059,.115,.031,.014)
   box(mask,0x79aabc,-.047,-.227,0,.058,.005,.032)
 }
 // Reuse the air cutaway outlet geometry and the original deck anchors.
 for(const r of Object.values(rows)){
   const unit=new T.Group()
   const [x,y,z]=r.center
   unit.position.set(x,z,y)
   for(const [name,g] of Object.entries(pieces)){
     if(name==='source'||name.startsWith('mask'))continue
     const copy=g.clone()
     copy.name=keyFor(r,name)
     unit.add(copy)
   }
   walk.add(unit)
 }
 for(const g of base.children)for(const m of g.children)m.material=m.material.clone()
 root.add(base)
 for(let i=0;i<2;i++){
   const vent=air.vent(rows['PSU-7L'].seats[i].vent)
   for(const m of vent.children)m.material=m.material.clone()
   base.add(vent);pieces['vent'+i]=vent
 }
 const fill=new T.DirectionalLight(0xf7fbff,1.05)
 fill.position.set(0,-2,1)
 root.add(fill)
 // The service side uses short local runs to the row interfaces.
 const runs=[]
 for(const [kind,x,c,r] of [['vent',-.13,0x148dc7,.025],['lamp',.035,0xe67d19,.008],['call',.143,0x6251bf,.007],['mask',.276,0xffbd27,.006]]){
   for(let i=0;i<2;i++){
     const g=piece('run'+kind+i)
     const stem=disc(g,c,x,0,0,r,1)
     const socket=disc(g,0x284c5b,x,.097,0,r+.007,.021)
     const branch=disc(g,c,x,.17,0,r,1)
     branch.rotation.x=Math.PI/2
     if(i===0&&kind!=='mask'){
       box(g,0x304b5e,x,.17,0,r*2+.035,.069,.072)
       disc(g,c,x,.211,0,r+.004,.045)
     }
     runs.push({g,kind,i,stem,socket,branch})
   }
 }
 function keyFor(r,name){
   if(name.startsWith('run'))return keyFor(r,name.slice(3))
   if(name==='panel')return r.id
   if(name==='lid'||name==='source')return r[name]
   return r.seats[+name.slice(-1)][name.slice(0,-1)]
 }
 function layout(){
   for(const [name,g] of Object.entries(pieces)){
     g.name=keyFor(row,name)
     if(name.startsWith('vent')){
       const [x,y,z]=nodes[g.name].center
       g.position.set(x-row.center[0],z-row.center[2],y-row.center[1])
     }
     if(name==='lid')g.rotation.z=opened?1.91:0
     if(name.startsWith('mask'))g.visible=opened
     if(name!=='panel'&&!name.startsWith('run')){
       const side=name.endsWith('0')?-1:1
       g.position.y=name==='source'?.14+.115*spread:name==='lid'?-.01-.12*spread:-spread*.12
       if(name==='lid')g.position.x=.359+.105*spread
       if(/\d$/.test(name))g.position.z=side*(.115+spread*.052)
     }
     for(const m of g.children){
       m.userData.glow??=m.material.emissive.clone()
       m.material.emissive.copy(m.userData.glow)
       if(g.name===chosen&&chosen!==row.id)m.material.emissive.add(new T.Color(0x006b63))
     }
   }
   for(const {kind,i,stem,socket,branch} of runs){
     const p=pieces[kind+i].position
     const top=kind==='mask'?pieces.source.position.y:.17
     stem.position.set(stem.position.x,(top+p.y)/2,p.z)
     stem.scale.y=top-p.y
     socket.position.z=p.z
     branch.position.set(branch.position.x,top,p.z/2)
     branch.scale.y=Math.abs(p.z)
   }
   redraw()
 }
 function fit(){
   const distance=Math.max(1.29,1.72/cam.aspect)
   if(rear)return look(V(0,.08,0),V(.25,1,.67).normalize(),distance+spread*.3)
   look(V(0,opened?-.104:0,0),V(.18,-1,.69).normalize(),distance+spread*.27)
 }
 function pick(ray,walking=false){
   const hit=ray.intersectObjects(walking?walk.children:base.children.filter(g=>g.visible),true)[0]
   return walking?hit:hit?'psu:'+hit.object.parent.name:undefined
 }
 function keys(r){
   return [...kinds.flatMap(kind=>r.seats.map(s=>s[kind])),r.lid,r.source]
 }
 function link(el,key,title=nodes[key].title,r=row){
   const b=button(el,title,()=>select(r.id,false,key),chosen===key)
   b.dataset.psu=key;b.title=nodes[key].title
 }
 function tree(value){
   filter=value
   const el=$('#tree')
   el.replaceChildren()
   for(const r of Object.values(rows).sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}))){
     const list=keys(r).filter(k=>[k,nodes[k].title,r.id,r.title].join(' ').toLowerCase().includes(filter))
     if(!list.length)continue
     const d=document.createElement('details')
     d.open=!!filter||r===row
     d.innerHTML='<summary>'+r.id.replace('PSU-','Seat pair ')+'<small>'+list.length+'</small></summary>'
     link(d,r.id,'Whole assembly',r)
     for(const k of list)link(d,k,undefined,r)
     el.append(d)
   }
   if(!el.childElementCount)el.textContent='No matching passenger units'
   const d=el.querySelector('details[open]')
   if(d&&!filter){
     const pane=el.parentElement,top=pane.querySelector('.paneTop').getBoundingClientRect().height
     const p=pane.getBoundingClientRect(),r=d.querySelector('summary').getBoundingClientRect()
     pane.scrollTop+=r.top-p.top-top
   }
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
 function draw(r,key,value,amount){
   if(row!==r)seatIndex=0
   row=r;chosen=key||r.id;spread=amount;root.visible=true
   const index=r.seats.findIndex(s=>Object.values(s).includes(chosen))
   if(index>=0)seatIndex=index
   const switchSide=chosen===r.source&&!rear||chosen.startsWith('MASK-')&&rear
   if(switchSide)rear=!rear
   if(chosen.startsWith('MASK-'))opened=true
   layout();tree(value)
   if(switchSide)fit()
   const n=nodes[chosen],info=$('#info'),map=$('#systemMap')
   const s=r.seats.find(s=>Object.values(s).includes(chosen))
   info.innerHTML='<h3>'+r.id+' · '+r.seats.map(s=>s.seat).join(' / ')+'</h3><h2>'+n.title+'</h2><code>'+chosen+'</code><p>'+(n.role||'Select a fitting to follow its system path. The panel serves both seats below it.')+'</p><div class="sysActions"></div>'
   const actions=info.querySelector('.sysActions')
   button(actions,rear?'Passenger side':'Rear connections',()=>{
     rear=!rear
     draw(r,chosen===r.source||chosen.startsWith('MASK-')?r.id:chosen,filter,spread);fit()
   }).id='psuRear'
   if(rear)info.insertAdjacentHTML('beforeend','<div class="psuKey"><b>Air</b><b>Lighting</b><b>Call</b><b>Oxygen</b></div>')
   button(actions,opened?'Stow masks':'Show masks',()=>{
     opened=!opened
     draw(r,chosen.startsWith('MASK-')?r.lid:chosen,filter,spread);fit()
   }).id='toggleMasks'
   if(s?.vent===chosen||s?.lamp===chosen){
     const dest=s.vent===chosen?s.vent:r.light
     button(actions,s.vent===chosen?'Trace ductwork':'Trace lighting',()=>{select(dest);fitExternal()}).id='psuTrace'
   }
   const list=document.createElement('div');list.className='peer'
   list.innerHTML='<h3>In this assembly</h3>'
   for(const k of keys(r))link(list,k)
   info.append(list)
   info.insertAdjacentHTML('beforeend','<hr><p>'+model.psu.basis+'</p>')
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

 return {root,draw,tree,fit,pick,explode(v){spread=v;layout()},reset(){opened=true;rear=false;seatIndex=0},get chosen(){return chosen}}
}
