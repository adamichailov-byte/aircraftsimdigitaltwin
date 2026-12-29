import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const $=s=>document.querySelector(s)
const xyz=([x,y,z])=>new T.Vector3(x,z,y)
const up=new T.Vector3(0,1,0)
const supply=0x138abd, back=0x886ac3, trace=0xff850d
const returnPart=n=>n.kind.startsWith('Return')||['FILTER','FAN','OUT'].includes(n.id)
const isOutlet=n=>['Seat vents','Diffusers','Return grilles'].includes(n.kind)

export function airSystem(model,world,installed,pairs,cam,look,redraw,button,select){
 const {units,ducts}=model.air
 const root=new T.Group(),walk=new T.Group(),objects={},segments=[],cache=new Map()
 installed.add(walk)
 world.add(root)
 root.visible=false
 function mesh(g,key,make,color,x=0,y=0,z=0){
   if(!cache.has(key))cache.set(key,make())
   const m=new T.Mesh(cache.get(key),new T.MeshStandardMaterial({color,roughness:.47}))
   m.userData.base=m.material.color.clone()
   m.position.set(x,y,z)
   g.add(m)
   return m
 }
 function box(g,c,w,h,d,x=0,y=0,z=0){
   return mesh(g,[w,h,d].join(),()=>new RoundedBoxGeometry(w,h,d,1,.012),c,x,y,z)
 }
 function tube(g,c,r,h,y=0){
   return mesh(g,'c'+r+','+h,()=>new T.CylinderGeometry(r,r,h,24),c,0,y)
 }
 for(const n of Object.values(units)){
   const g=objects[n.id]=new T.Group()
   root.add(g)
   g.name=n.id
   g.position.copy(xyz(n.center))
   const c=returnPart(n)?back:supply
   switch(n.kind){
     case 'Seat vents':
       box(g,0xe7eff3,.192,.03,.226,0,.019)
       tube(g,0x536875,.075,.025,-.004)
       tube(g,0xd0dfe6,.062,.03,-.022)
       tube(g,0x1c3344,.045,.018,-.041)
       tube(g,0x86b6bd,.022,.014,-.052)
       tube(g,c,.047,.068,.058)
       break
     case 'Diffusers':
       box(g,0xd2e2eb,.26,.077,.116)
       for(const z of [-.024,0,.024])box(g,0x183748,.22,.01,.013,0,-.04,z)
       break
     case 'Return grilles':
       box(g,0xd6e1ef,.39,.183,.04)
       for(let i=-3;i<=3;i++)box(g,0x33405a,.34,.011,.05,0,i*.02)
       break
     case 'Row distribution':
       box(g,c,.173,.114,.29)
       box(g,0xbad4e2,.185,.025,.30,0,.027)
       break
     case 'Air handling':
       if(n.id==='FAN'){
         tube(g,c,.155,.246).rotation.z=Math.PI/2
         for(const x of [-.11,.11])tube(g,0x465567,.17,.018).rotation.z=Math.PI/2
       }else{
         box(g,c,n.id==='MIX'?.352:.26,.268,.34)
         for(const x of [-.09,.09])box(g,0x38586a,.022,.28,.35,x)
         if(n.id==='FILTER')for(let i=-3;i<=3;i++)box(g,0xf4edcf,.014,.29,.31,i*.023)
       }
       break
     default:
       tube(g,c,.083,.145).rotation.z=Math.PI/2
       for(const x of [-.068,.068])tube(g,0x536b80,.088,.017).rotation.z=Math.PI/2
   }
   if(isOutlet(n)){
     const copy=g.clone()
     for(const m of copy.children)m.material=m.material.clone()
     walk.add(copy)
   }
 }
 for(const edge of ducts){
   const g=new T.Group(),r=edge.radius,c=edge.circuit==='supply'?supply:back
   g.name=edge.circuit==='supply'?edge.target:edge.source
   root.add(g)
   const points=edge.route.map(xyz)
   for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i],dir=b.clone().sub(a)
     const pipe=tube(g,c,r,dir.length())
     pipe.position.copy(a).lerp(b,.5)
     pipe.quaternion.setFromUnitVectors(up,dir.clone().normalize())
     if(i>1)mesh(g,'s'+r,()=>new T.SphereGeometry(r,16,12),c).position.copy(a)
     if(dir.length()>.37){
       const arrow=mesh(g,'a'+r,()=>new T.ConeGeometry(r*1.47,r*2.1,16),0xc8e7f6)
       arrow.position.copy(pipe.position)
       arrow.quaternion.copy(pipe.quaternion)
       arrow.userData.arrow=true
     }
   }
   segments.push({edge,g})
 }
 const marker=new T.Box3Helper(new T.Box3(),0xad5000)
 root.add(marker)
 let id='VENT-7A',isolated=false,hideSeats=false,spread=.25
 function path(key,reverse,circuit){
   const out=[],from=reverse?'target':'source',to=reverse?'source':'target'
   while(true){
     const edge=ducts.find(e=>e.circuit===circuit&&e[from]===key&&e.target!=='OUT')
     if(!edge)break
     out.push(edge)
     key=edge[to]
   }
   return reverse?out.reverse():out
 }
 function branches(key,circuit){
   const reverse=circuit==='return'
   const list=ducts.filter(e=>e.circuit===circuit&&e[reverse?'target':'source']===key)
   return list.flatMap(e=>[e,...branches(e[reverse?'source':'target'],circuit)])
 }
 function route(){
   if(id==='OUT')return ducts.filter(e=>e.target==='OUT')
   if(returnPart(units[id]))return [...branches(id,'return'),...path(id,false,'return')]
   return [...path(id,true,'supply'),...branches(id,'supply')]
 }
 function lift(n){
   return spread*(n.center[2]<0?-.66:n.kind==='Return grilles'?0:1.1)
 }
 function paint(g,active){
   g.visible=active||!isolated
   for(const m of g.children){
     m.material.color.copy(m.userData.base)
     if(active)m.material.color.lerp(new T.Color(m.userData.arrow?0xffefb2:trace),m.userData.arrow?1:.9)
     m.material.emissive.set(active?0x582000:0)
   }
 }
 function layout(){
   const edges=new Set(route()),nodes=new Set([id])
   for(const e of edges){nodes.add(e.source);nodes.add(e.target)}
   for(const [key,g] of Object.entries(objects)){
     g.position.y=units[key].center[2]+lift(units[key])
     paint(g,nodes.has(key))
   }
   for(const {edge,g} of segments){
     // Stretch only the vertical run across the exploded floor or ceiling gap.
     const a=units[edge.source],b=units[edge.target]
     const delta=lift(b)-lift(a)
     g.scale.y=delta?1+delta/(b.center[2]-a.center[2]):1
     g.position.y=lift(a)+a.center[2]*(1-g.scale.y)
     paint(g,edges.has(edge))
   }
   for(const [key,g] of Object.entries(pairs)){
     const n=model.nodes[key]
     g.visible=!hideSeats&&n.kind==='Seats'&&(!isolated||nodes.has('BOX-'+key.split('row')[1])||nodes.has('GR-'+key.split('row')[1]))
     g.position.copy(xyz(n.pos))
   }
   marker.box.setFromObject(objects[id]).expandByScalar(.037)
   redraw()
 }
 function fit(){
   const t=Math.tan(cam.fov*Math.PI/360)
   look(new T.Vector3(7.57,.83,0),new T.Vector3(.24,.75,1).normalize(),Math.max(6.45/(cam.aspect*t)+2,4.65/t))
 }
 function focus(){
   const n=units[id],p=objects[id].position
   const sign=Math.sign(p.z)||1
   const dir=isOutlet(n)?new T.Vector3(.64,-.30,-sign):new T.Vector3(.48,.7,sign)
   if(n.kind==='Return grilles')dir.set(.65,.28,sign)
   look(p,dir.normalize(),(isOutlet(n)?1.63:3.3)/Math.min(1,cam.aspect))
 }
 function link(el,key,label=units[key].title){
   const b=button(el,label,()=>select(key),key===id)
   b.dataset.device=key;b.title=units[key].title
 }
 let search=''
 function tree(filter){
   search=filter
   const el=$('#tree')
   el.replaceChildren()
   for(const kind of ['Seat vents','Row distribution','Diffusers','Supply ducts','Air handling','Return grilles','Return ducts']){
     const list=Object.values(units).filter(n=>n.kind===kind&&[n.title,n.id,n.pair,kind].join(' ').toLowerCase().includes(filter))
     if(!list.length)continue
     list.sort((a,b)=>a.title.localeCompare(b.title,'en',{numeric:true}))
     const group=document.createElement('details')
     group.open=!!filter||kind===units[id].kind
     group.innerHTML='<summary>'+kind+'<small>'+list.length+'</small></summary>'
     for(const n of list)link(group,n.id)
     el.append(group)
   }
   if(!el.childElementCount)el.textContent='No matching air components'
   const active=el.querySelector('.active')
   if(active&&!filter){
     const pane=el.parentElement,top=pane.querySelector('.paneTop').getBoundingClientRect().height
     const p=pane.getBoundingClientRect(),r=active.getBoundingClientRect()
     pane.scrollTop+=r.top-p.top-(top+Math.max(0,(pane.clientHeight-top-r.height)/2))
   }
 }
 function draw(key,filter,value){
   const changed=key!==id
   id=key;spread=value;root.visible=true
   tree(filter)
   const n=units[id],info=$('#info'),panel=$('#systemMap')
   const edges=route(),vents=edges.filter(e=>e.target.startsWith('VENT-')).length
   info.innerHTML='<h3>'+n.kind+'</h3><h2>'+n.title+'</h2><code>'+id+'</code><p>'+n.role+'</p><div class="sysActions"></div>'
   const actions=info.querySelector('.sysActions')
   button(actions,'Focus',focus)
   if(n.kind==='Seat vents')button(actions,'Passenger unit',()=>select('PSU-'+n.pair.split('row')[1],false,id))
   button(actions,isolated?'Show network':'Isolate path',()=>{isolated=!isolated;draw(id,search,spread);fit()},isolated)
   button(actions,hideSeats?'Show seats':'Hide seats',()=>{hideSeats=!hideSeats;draw(id,search,spread)},hideSeats)
   function peers(title,keys){
     if(!keys.length)return
     const el=document.createElement('div');el.className='peer'
     el.innerHTML='<h3>'+title+'</h3>'
     for(const k of keys)link(el,k)
     info.append(el)
   }
   if(vents>1)info.insertAdjacentHTML('beforeend','<p><b>'+vents+' seat vents</b> supplied through this component.</p>')
   peers('Air enters from',ducts.filter(e=>e.target===id).map(e=>e.source))
   peers('Air flows to',ducts.filter(e=>e.source===id).map(e=>e.target))
   if(n.pair){
     const label=n.pair.split('row')[1]
     peers('Row '+label+' · shared cabin space',Object.values(units).filter(v=>v.pair===n.pair&&isOutlet(v)&&v.id!==id).map(v=>v.id))
   }
   info.insertAdjacentHTML('beforeend','<hr><h3>Model basis</h3><p>'+model.air.basis+' The supply and return openings share cabin air. No sealed connection runs between them.</p>')
   panel.innerHTML='<div class="mapTop"><strong>Air distribution</strong><div class="airKey"><b>Selected</b><b>Supply</b><b>Return</b></div></div>'
   function row(title,keys,cls){
     const line=document.createElement('div')
     line.className='sysPath '+cls
     line.innerHTML='<strong>'+title+'</strong><div></div>'
     const chain=line.lastChild
     keys.forEach((key,i)=>{
       if(i)chain.insertAdjacentHTML('beforeend','<span>→</span>')
       link(chain,key,key)
     })
     panel.append(line)
     if(chain.querySelector('.active'))chain.scrollLeft=chain.querySelector('.active').offsetLeft-chain.clientWidth/2
   }
   const inlet=path(id,true,'supply')
   const outlet=path(id,false,'return')
   if(!returnPart(n))row('Supply',[...inlet.map(e=>e.source),id],'data')
   else {
     const side=n.pair?.slice(-1)||(id.startsWith('RET-')?id.slice(-1):null)
     row('Supply',side?['PACK','MIX','SUP-'+side]:['PACK','MIX'],'data')
   }
   const start=n.pair?'GR-'+n.pair.split('row')[1]:'COL'
   row('Return',id==='OUT'?['COL','OUT']:returnPart(n)?[id,...outlet.map(e=>e.target)]:[start,...path(start,false,'return').map(e=>e.target)],'airReturn')
   $('#status').innerHTML='52 seat vents · 26 diffusers · 26 returns <span>Illustrative air distribution · CPACS seat layout</span>'
   layout()
   if(changed){
     const p=objects[id].position.clone().project(cam)
     if(Math.abs(p.x)>.94||Math.abs(p.y)>.75||Math.abs(p.z)>1)fit()
   }
 }
 function pick(ray,walking=false){
   const groups=walking?walk.children:[...Object.values(objects),...segments.map(s=>s.g)]
   const hit=ray.intersectObjects(groups.filter(g=>g.visible),true)[0]
   return walking?hit:hit?.object.parent.name
 }
 return {root,tree,draw,fit,focus,pick,vent:key=>objects[key].clone(),reset(){isolated=hideSeats=false},explode(value){spread=value;layout()}}
}
