import {cabinEnvironment,finishSurface} from './finishes.js'
import {spans} from './seatRails.mjs'
import {quickTour} from './tour.js'
import {monitor} from './monitor.js'
import {interfaceControls} from './interface.js'
import {seatPair,interior} from './interior.js'
import {systems} from './systems.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import model from '../data/aircraft.json'
import {network} from './network.js'
const isSystem=view=>view==='electrical'
const circuit=network(model)
const $=s=>document.querySelector(s),canvas=$('canvas'),scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.012,130)
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
const controls=new OrbitControls(cam,canvas)
controls.maxDistance=60;controls.minDistance=.4;controls.maxPolarAngle=Math.PI*.92
const sun=new T.DirectionalLight(0xfff7ed,2.05)
sun.position.set(-6,10,5)
const daylight=new T.HemisphereLight(0xfffcf4,0xa4b1d4,1.68)
scene.add(daylight,sun)
scene.environment=cabinEnvironment()
scene.environmentIntensity=.24
// A stationary broad key, cached until the Walk geometry changes.
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
sun.castShadow=true
sun.shadow.mapSize.set(2048,1024)
Object.assign(sun.shadow.camera,{left:-8.4,right:8.4,top:2.6,bottom:-2.6,near:.1,far:14})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias=.003
sun.shadow.bias=-.00018
sun.shadow.radius=3
scene.add(sun.target)
const fill=new T.DirectionalLight(0xffedd9,.62)
fill.position.set(-4,2,-6)
scene.add(fill)
const items=Object.values(model.nodes),groups={},context=new T.Group()
scene.add(context)
const steel=0x899da9,light=0xe3e9ed,blue=0x254464,dark=0x162f47
function box(g,color,x,y,z,w,h,d,r=0,tilt=0){
 const geom=r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d).toNonIndexed()
 geom.rotateZ(tilt).translate(x,y,z)
 const list=(g.userData.parts??={})
 ;(list[color]??=[]).push(geom)
}
function finish(g,opacity=1){
 for(const [color,parts] of Object.entries(g.userData.parts)){
   const mat=new T.MeshStandardMaterial({color:+color,roughness:.72,transparent:opacity<1,opacity})
   mat.userData.initial=+color
   const geo=mergeGeometries(parts)
   const type=model.nodes[g.name]?.kind
   if(['Galleys','Lavatories','Doors'].includes(type)){
     mat.metalness=[steel,0x8594a0,0x738696,0xb5c2ca].includes(+color)?.54:.035
     finishSurface(mat,'fitting',geo)
     if(+color===0xfff6db)mat.emissive.set(0xffedcb)
   }
   g.add(new T.Mesh(geo,mat))
   parts.forEach(p=>p.dispose())
 }
 delete g.userData.parts
}
function build(m){
 const g=new T.Group(),[x,y,z]=m.pos,[w,d,h]=m.size
 g.position.set(x,z,y);g.name=m.id;groups[m.id]=g;scene.add(g)
 if(m.route){
   g.position.set(0,0,0)
   const pts=m.route.map(([x,y,z])=>new T.Vector3(x,z,y))
   for(let i=1;i<pts.length;i++){
     const v=pts[i].clone().sub(pts[i-1])
     const seg=new T.CylinderGeometry(.018,.018,v.length()+.012,8).toNonIndexed()
     if(!seg.attributes.position.array.every(Number.isFinite)) throw Error(m.id)
     seg.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()))
     seg.translate(...pts[i].clone().lerp(pts[i-1],.5).toArray())
     const parts=g.userData.parts??={}
     ;(parts[0x536779]??=[]).push(seg)
   }
 }else if(m.system){
   box(g,dark,0,h/2,0,w,h,d,.025)
   if(m.kind==='Lights'){
     for(const dy of [0,h])box(g,0xffecb1,0,dy,0,w-.05,.025,d-.045,.012)
   }else{
     box(g,steel,0,h,0,w-.04,.018,d-.04)
     for(let k=-1;k<=1;k++)box(g,dark,k*.062,h+.014,0,.028,.012,d*.56)
   }
 }else if(m.kind==='Seats')return seatPair(g)
 else if(['Galleys','Lavatories'].includes(m.kind)){
   const gal=m.kind==='Galleys'
   box(g,light,0,h/2+.035,0,w,h-.07,d,.065)
   box(g,0x526574,0,.041,0,w-.084,.082,d-.084,.018)
   for(const side of [-1,1]){
     const z=side*(d/2+.002)
     box(g,gal?0xc1ccd6:0xe9e6df,0,h*.49,z,w-.081,h-.177,.017,.008)
     box(g,0x233750,0,.19,z+side*.01,w-.084,.192,.012,.005)
     for(let j=0;j<6;j++)box(g,0x536579,0,.135+j*.019,z+side*.017,w*.62,.006,.005,.002)
     if(!gal){
       for(const edge of [-1,1])box(g,0x7a8897,edge*(w/2-.069),.94,z+side*.012,.01,1.489,.01,.003)
       box(g,0x293f57,-.19,1.39,z+side*.018,.185,.215,.026,.011)
       box(g,0x4ed1aa,.2,1.12,z+side*.016,.082,.014,.008,.003)
       box(g,steel,.2,1,z+side*.02,.059,.128,.019,.009)
       box(g,0x3d5063,.154,1,z+side*.04,.145,.024,.03,.009)
     }
     box(g,0x8f9eaa,0,h*.31,z+side*.008,w-.083,.009,.007,.003)
     box(g,0x718290,0,h*.64,z+side*.008,w-.083,.009,.007,.003)
     box(g,0x4e5f6e,.2,h*.57,z+side*.008,.124,.042,.012,.006)
     box(g,0xa4b2bf,.2,h*.57,z+side*.016,.096,.024,.009,.004)
   }
   const side=x<5?1:-1
   const cols=gal?Math.round(d/.48):1
   for(let k=0;k<cols;k++){
     const v=(k+.5)*d/cols-d/2
     box(g,gal?steel:0xb5c6cd,side*w/2,.87,v,.025,1.61,d/cols-.04,.01)
     if(gal){
       const a=side*(w/2+.033),width=d/cols-.068
       box(g,0x354859,a,.48,v,.04,.86,width,.015)
       box(g,0x8594a0,a+side*.021,.48,v,.02,.75,width-.034,.009)
       for(const Y of [.15,.57,.735])box(g,steel,a+side*.034,Y,v,.016,.019,width-.04)
       box(g,dark,a+side*.046,.82,v,.035,.053,width*.53,.011)
       box(g,0xc3cbd2,a+side*.069,.82,v,.016,.017,width*.45,.006)
       for(const edge of [-1,1]){
         box(g,0x26303d,a+side*.028,.075,v+edge*width*.31,.041,.11,.055,.016)
         box(g,steel,a+side*.043,.49,v+edge*(width*.5-.029),.017,.76,.014,.005)
       }
       for(let j=0;j<5;j++)box(g,0x414f5f,a+side*.037,.206+.018*j,v,.008,.007,width*.58,.002)
       box(g,k%2?0xb33f31:0x276e63,a+side*.046,.128,v,.04,.026,.083,.009)
       box(g,0xb9462d,a+side*.049,.92,v-.09,.035,.045,.155,.009)
       box(g,0xb5c2ca,a,.985,v,.091,.043,width+.05,.012)
       for(const Y of [1.21,1.535]){
         box(g,0x354859,a,Y,v,.045,.302,width,.012)
         box(g,0x738696,a+side*.023,Y,v,.02,.262,width-.039,.008)
         box(g,dark,a+side*.04,Y+.045,v,.028,.043,width*.5,.008)
         box(g,light,a+side*.051,Y-.065,v,.009,.04,.112)
         box(g,steel,a+side*.056,Y+.045,v,.013,.012,width*.42,.004)
         for(const t of [-1,1])box(g,0x25374d,a+side*.039,Y,v+t*(width*.5-.036),.01,.111,.016,.003)
         if(k%2===0&&Y<1.4){
           box(g,0x172338,a+side*.054,Y-.053,v,.012,.122,width*.73,.009)
           box(g,0x557282,a+side*.061,Y-.046,v,.007,.056,width*.59,.003)
           box(g,0x4ed1aa,a+side*.066,Y-.098,v+.086,.006,.009,.027)
         }
       }
     }else{
       box(g,0xd5d9dc,side*(w/2+.02),.87,v,.02,1.57,d-.093)
       box(g,steel,side*(w/2+.035),.87,v,.015,1.54,.021)
       box(g,dark,side*(w/2+.044),.9,v+.29,.045,.04,.11)
       box(g,dark,side*(w/2+.046),1.34,v+.23,.013,.215,.192,.009)
       box(g,steel,side*(w/2+.044),.966,v+.29,.016,.034,.104,.006)
       box(g,0x60bebc,side*(w/2+.056),.966,v+.29,.012,.016,.067)
       for(let j=0;j<8;j++)box(g,0x637683,side*(w/2+.032),.195+j*.013,v-.21,.011,.006,.267)
     }
   }
   if(gal)box(g,0xfff6db,side*(w/2+.055),1.023,0,.065,.019,d-.053,.006)
   box(g,0x738b9a,0,h-.12,0,w+.005,.039,d+.008,.012)
   box(g,0xdbe2e2,0,h-.092,0,w+.018,.022,d+.02,.009)
 }else if(m.kind==='Doors'){
   box(g,0x748695,0,h/2,0,w+.028,h+.026,d+.019,.032)
   box(g,0xb6c8cf,0,h/2,0,w,h,d+.026,.03)
   box(g,dark,0,h*.70,0,.234,.31,d+.043,.037)
   box(g,0xbbe4ee,0,h*.70,0,.19,.263,d+.052,.04)
   box(g,0x657a85,0,h*.36,0,w*.56,.104,d+.044,.02)
   box(g,0xd06a36,0,h*.36,0,w*.45,.042,d+.072)
   for(const sign of [-1,1]){
     box(g,steel,sign*(w/2-.04),h*.49,0,.013,h*.93,d+.026)
     for(const level of [.18,.48,.86])box(g,light,sign*(w/2-.044),level*h,0,.06,.084,d+.052,.009)
   }
 }else if(m.kind==='Frames'){
   for(let k=0;k<30;k++){
     const a=k*Math.PI/15
     box(g,steel,0,0,0,.048,.048,.318)
     g.userData.parts[steel].at(-1).rotateX(a).translate(0,.87+1.43*Math.cos(a),1.43*Math.sin(a))
   }
 }else if(m.kind==='Passages')box(g,0x66a9c0,0,.015,0,w,.025,d)
 else if(m.kind==='Rails'){
   for(const [span,[start,end]] of Object.entries(spans(m))){
     box(g,span==='source'?0x466782:0x438689,(start+end)/2-x,h/2,0,end-start,h,d-.006)
   }
 }
 else box(g,m.kind==='Crossbeams'?0x657780:0xb3c5cc,0,m.kind==='Crossbeams'?-h/2:h/2,0,w-.004,h,d-.006)
 finish(g,m.kind==='Passages'?.52:1)
}
items.forEach(build)
for(const item of items.filter(n=>['Seats','Galleys','Doors','Lavatories'].includes(n.kind))){
 const g=groups[item.id]
 if(item.kind==='Lavatories'){
   const c=document.createElement('canvas')
   c.width=256;c.height=288
   const ink=c.getContext('2d')
   ink.fillStyle='#20374f';ink.fillRect(0,0,256,288)
   ink.fillStyle='#fcfcf5';ink.textAlign='center'
   ink.font='bold 34px Arial';ink.fillText('LAVATORY',128,247)
   for(const x of [76,180]){
     ink.beginPath();ink.arc(x,52,16,0,Math.PI*2);ink.fill()
     ink.fillRect(x-22,74,44,59)
     for(const offset of [-15,3])ink.fillRect(x+offset,130,12,54)
   }
   ink.beginPath();ink.moveTo(180,73);ink.lineTo(145,149);ink.lineTo(215,149);ink.fill()
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
   const sign=new T.MeshStandardMaterial({map,roughness:.64})
   sign.userData.initial=0xffffff
   const facing=item.pos[0]<5?1:-1
   const badge=new T.Mesh(new T.PlaneGeometry(.174,.198),sign)
   badge.position.set(facing*(item.size[0]/2+.054),1.34,.23)
   badge.rotation.y=facing*Math.PI/2
   g.add(badge)
   for(const side of [-1,1]){
     const plaque=new T.Mesh(new T.PlaneGeometry(.174,.198),sign)
     plaque.position.set(-.19,1.39,side*(item.size[1]/2+.034))
     if(side<0)plaque.rotation.y=Math.PI
     g.add(plaque)
   }
 }
 for(const m of g.children){m.castShadow=true;m.receiveShadow=true}
}
const enclosed=interior(model)
scene.add(enclosed)
enclosed.traverse(mesh=>{if(mesh.userData.part==='carpet')mesh.receiveShadow=true})
box(context,0x718493,7.6,-.075,0,15.4,.138,2.87,.04)
box(context,0x465b70,7.6,-.009,0,15.34,.018,.5)
for(const z of [-.245,.245])box(context,0xa6b6c1,7.6,.001,z,15.3,.003,.012)
for(const m of items.filter(m=>m.kind==='Seats')){
 const x=m.pos[0]
 box(context,light,x,.70,-1.429,.786,1.4,.06,.027)
 box(context,steel,x,1.01,-1.393,.306,.413,.035,.055)
 box(context,0xd1ebf4,x,1.01,-1.371,.264,.37,.036,.06)
 box(context,0x627585,x,.003,m.pos[1],.636,.005,.952)
}
finish(context)
const structural=m=>m?.source==='fuselageStructure.xml'
const center=m=>new T.Vector3(m.pos[0],m.pos[2]+m.size[2]/2,m.pos[1])
const modes={engineering:['orbit','plan','walk','structure'],systems:['systems','electrical','diagram'],manufacturing:['status']}
const workspaceFor=view=>Object.keys(modes).find(space=>modes[space].includes(view))
const monitoring=()=>mode==='diagram'||mode==='status'
const passengerScene=()=>mode==='systems'||monitoring()&&!monitorView.lighting
const lastView={engineering:'orbit',systems:'systems',manufacturing:'status'}
let current='mainDeck_row7L',baseSelection='mainDeck_row7L',mode='orbit',links=false,solo=false,dirty=true,heading=0,pitch=0
const neighbors=id=>model.edges.filter(e=>e.a===id||e.b===id).map(e=>({id:e.a===id?e.b:e.a,rel:e.a===id?e.kind:e.reverse,evidence:e.evidence}))
const normal=new T.Vector3(-.68,1,1).normalize()
function look(p,dir,r){
 controls.target.copy(p);cam.position.copy(p).addScaledVector(dir,r);controls.update();dirty=true
}
const explorer=systems(model,groups,context,cam,look,()=>dirty=true,enclosed,renderer,key=>{
 setMode('orbit')
 select(key)
})
enclosed.add(explorer.installed)
explorer.world.environment=scene.environment
explorer.world.environmentIntensity=.2
const monitorView=monitor(model,explorer,{
 select:id=>ui.select(id,true),
 switch:next=>{ui.remember();setMode(next)},
 fit,focus,paint:paintMonitor
})
// Reuse the cabin meshes at their assembled positions for the build overview.
const statusParts=new T.Group()
const statusObjects=new Map()
scene.add(statusParts)
statusParts.visible=false
function paintStatusParts(){
 if(!statusObjects.size){
   for(const [g,entry] of explorer.geometry.objects){
     if(!['Overhead services','Entertainment equipment'].includes(entry.layer))continue
     if(model.psu.rows[entry.key]||entry.stowed)continue
     const copy=g.clone()
     copy.position.copy(entry.initial)
     if(model.psu.rows[g.parent.name])copy.position.add(explorer.geometry.objects.get(g.parent).initial)
     copy.name=entry.key
     copy.traverse(mesh=>{
       if(!mesh.material)return
       mesh.material=mesh.material.clone()
       mesh.material.userData.initial=mesh.material.color.getHex()
     })
     statusParts.add(copy)
     statusObjects.set(entry.key,copy)
   }
 }
 const {localLayers,hidden}=explorer.geometry.state
 for(const [id,g] of statusObjects){
   const color=monitorView.color(id)
   const layer=model.systems.devices[id]?'Entertainment equipment':'Overhead services'
   g.visible=!!color&&!hidden.has(id)&&!localLayers.has(layer)
   if(!g.visible)continue
   for(const mesh of g.children){
     if(!mesh.material)continue
     mesh.material.color.set(color)
     mesh.material.emissive.set(0x101010)
   }
 }
}
function paintMonitor(){
 statusParts.visible=monitorView.status&&monitorView.lighting
 if(statusParts.visible)paintStatusParts()
 if(!monitorView.lighting){
   explorer.diagramPath(monitorView.medium,monitorView.isolated)
   dirty=true
   return
 }
 const selected=monitorView.subject
 const active=model.nodes[selected]?.system?circuit.trace(selected).active:new Set()
 for(const n of items){
   const g=groups[n.id]
   g.visible=!structural(n)&&(!monitorView.isolated||active.has(n.id)||selected===n.id)
   for(const mesh of g.children){
     const mat=mesh.material
     mat.color.set(mat.userData.initial)
     mat.emissive.set(0)
     mat.depthTest=true
     mesh.renderOrder=0
     if(n.system||monitorView.status&&n.kind==='Seats'){
       const color=monitorView.color(n.id)
       if(color||n.system)mat.color.set(color|| (selected===n.id?0x44efd0:active.has(n.id)?0xffae51:0x788394))
       if(active.has(n.id))mat.emissive.set(color?0x202020:0x663511)
     }
   }
 }
 context.visible=!monitorView.isolated
 enclosed.visible=false
 ui?.applyLayers()
 dirty=true
}
function fit(){
 if(monitoring()&&!monitorView.lighting&&monitorView.isolated)return explorer.focus()
 if(passengerScene())return explorer.fit()
 if(mode==='walk'){cam.position.set(13.76,1.39,0);heading=Math.PI;pitch=-.10;walkLook();return}
 if(isSystem(mode)||monitoring()){
   const t=Math.tan(T.MathUtils.degToRad(cam.fov/2))
   look(new T.Vector3(7.25,1,0),new T.Vector3(-.15,1,.44).normalize(),Math.max(8.35/(cam.aspect*t)+1,4.1/t))
   return
 }
 const top=mode==='plan',structure=mode==='structure'
 const dir=top?new T.Vector3(0,1,.00001):normal
 const t=Math.tan(T.MathUtils.degToRad(cam.fov/2))
 const w=structure?2.8:7.7
 look(new T.Vector3(structure?3.65:7.6,structure?.45:.56,0),dir,Math.max((w+1)/(cam.aspect*t)+1,(top?2:structure?3.6:4.9)/t+2))
}
function focus(){
 if(monitoring()&&!monitorView.lighting)return explorer.focus()
 if(monitoring()&&!model.nodes[current])return fit()
 if(monitoring()&&model.nodes[current]?.route){
   const lamp=explorer.graph.edges.find(e=>e.id===current)?.target
   if(lamp)return look(center(model.nodes[lamp]),new T.Vector3(-.2,1,.55).normalize(),4.8)
 }
 const m=model.nodes[current]
 if(mode==='walk'){cam.position.x=Math.max(1.4,Math.min(14,m.pos[0]-1));heading=Math.atan2(m.pos[1],m.pos[0]-cam.position.x);pitch=-.55;walkLook();return}
 const r=Math.max(...m.size)*2.2+.95
 look(center(m),mode==='plan'?new T.Vector3(0,1,.00001):normal,r/Math.min(1,cam.aspect))
}
function walkLook(){
 cam.lookAt(cam.position.clone().add(new T.Vector3(Math.cos(heading),Math.tan(pitch),Math.sin(heading))))
 dirty=true
}
function setMode(next,overview=false){
 const space=workspaceFor(next)
 if(!modes[space].includes(next))return
 const previous=mode
 const origin=monitoring()?monitorView.subject:mode==='systems'?explorer.component:current
 mode=next
 const inside=mode==='walk'
 renderer.shadowMap.enabled=inside
 renderer.shadowMap.needsUpdate=inside
 sun.position.set(...(inside?[7.6,7,.74]:[-6,10,5]))
 sun.target.position.set(inside?7.6:0,0,0)
 sun.intensity=inside?1.34:1.85
 daylight.intensity=inside?1.21:1.65
 fill.visible=inside
 scene.environmentIntensity=inside?.54:.24
 renderer.clippingPlanes=[]
 lastView[space]=next
 cam.fov=next==='walk'?66:38;cam.updateProjectionMatrix()
 document.querySelector('main').classList.toggle('systems',mode==='systems')
 $('section').classList.toggle('power',isSystem(mode))
 for(const b of $('#workspace').children){
   const on=b.dataset.workspace===space
   b.classList.toggle('active',on)
   if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')
 }
 for(const group of document.querySelectorAll('#subnav .tabgroup'))group.classList.toggle('active',group.dataset.space===space)
 for(const b of document.querySelectorAll('#subnav [data-mode]')){
   if(b.dataset.mode==='systems')continue
   const on=b.dataset.mode===mode
   b.classList.toggle('active',on)
   b.setAttribute('aria-selected',String(on))
 }
 $('#passengerTools').hidden=mode!=='systems'
 $('#cameraTools').hidden=mode==='systems'
 $('#tag').style.display='none'

 $('#info').scrollTop=0
 $('#related').hidden=isSystem(mode)
 controls.enabled=mode!=='walk';controls.enableRotate=mode!=='plan'
 solo=false;links=false
 const dock=$('#atlasDock')
 $('#inspector').classList.toggle('statusPanel',mode==='status')
 if(mode==='status')$('#info').before(dock)
 else $('#viewport').append(dock)
 dock.hidden=!monitoring()
 statusParts.visible=false
 if(monitoring()){
   const initialSeat=origin==='mainDeck_row7L'&&previous==='orbit'
   const id=overview||initialSeat?'':origin
   monitorView.open(next,id)
   current=monitorView.subject
   if(!monitorView.lighting) explorer.focus()
   else if(current) focus()
   else fit()
   ui?.sync()
   return
 }
 if(mode==='systems'){
   explorer.enter()
   if(previous==='diagram'||previous==='status'){
     const key=monitorView.device
     if(explorer.graph.nodes[key])explorer.select(key)
     else explorer.select('')
   }
   ui?.sync()
   return
 }
 if(space==='engineering'){
   if(mode==='structure'){
     if(!structural(model.nodes[current]))current='Fuselage_paxPanelL21'
   }else if(!model.nodes[current]||structural(model.nodes[current])||previous==='systems'||isSystem(previous)){
     current=baseSelection&&model.nodes[baseSelection]&&!structural(model.nodes[baseSelection])?baseSelection:'mainDeck_row7L'
   }
   if(!structural(model.nodes[current]))baseSelection=current
 }else if(!model.nodes[current]?.system){
   if((previous==='diagram'||previous==='status')&&!model.nodes[current])current='LT-07L'
   const source=structural(model.nodes[current])?baseSelection:current
   const fallback=neighbors(source).find(e=>e.rel==='Overhead light')?.id
   current=fallback||'LT-07L'
 }
 fit();update()
 ui?.sync()
}
function openWorkspace(space){
 if(workspaceFor(mode)===space)return
 const subject=mode==='systems'?explorer.component:current
 const device=explorer.graph.nodes[subject]
 if(space==='manufacturing'&&(device?.host&&subject.startsWith('IFE-')||model.nodes[subject]?.system&&mode!=='diagram'))return setMode('status')
 setMode(lastView[space],space==='manufacturing'&&lastView[space]==='status')
}
function select(id,zoom=false){
 if(monitoring()){
   const key=id?.startsWith('psu:')?id.slice(4):id
   monitorView.open(mode,key)
   current=monitorView.subject
   if(zoom&&current)focus()
   else if(!current)fit()
   $('#info').scrollTop=0
   return
 }
 if(mode==='systems')return explorer.select(id,zoom)
 if(mode==='walk'&&(model.psu.rows[id]||model.psu.parts[id])){
   setMode('systems');explorer.select(model.psu.parts[id]?.row||id,false,id);return
 }
 if(mode==='walk'&&model.air.units[id]){setMode('systems');explorer.select(id);explorer.fit();return}
 const next=model.nodes[id]
 if(!next)return
 if(!!next.system!==(isSystem(mode)))setMode(next.system?'electrical':'orbit')
 if(structural(next)!==structural(model.nodes[current]))setMode(structural(next)?'structure':'orbit')
 current=id
 if(['orbit','plan','walk','structure'].includes(mode)&&!structural(next))baseSelection=id
 update()
 $('#info').scrollTop=0
 if(zoom)focus()
 ui?.sync()
}
function update(){
 const m=model.nodes[current],near=neighbors(current)
 const power=isSystem(mode)
 const trace=power?circuit.trace(current):null
 for(const n of items){
   const g=groups[n.id],sel=n===m,adj=links&&near.some(e=>e.id===n.id)
   const traced=power&&(trace.active.has(n.id)||sel)
   g.visible=power?(!structural(n)&&(!solo||traced)):(!n.system&&(sel||adj||(!solo&&structural(n)===(mode==='structure'))))
   if(mode==='walk'&&n.kind==='Passages')g.visible=false
   for(const o of g.children){
     const mat=o.material
     mat.emissive.set(0)
     if(power){
       mat.color.set(mat.userData.initial)
       if(traced){
         mat.color.set(sel?0x007565:0xe16509)
         mat.emissive.set(sel?0x00574c:0x682600)
       }else if(!n.system)mat.color.lerp(new T.Color(0xc5d3da),.78)
       mat.depthTest=!traced
       o.renderOrder=sel?6:traced?(n.route?3:4):0
       continue
     }
     mat.depthTest=!(adj&&structural(n)&&mode!=='structure');o.renderOrder=mat.depthTest?0:3
     mat.color.set(mat.userData.initial)
     if((sel||adj)&&mode!=='walk')mat.color.lerp(new T.Color(sel?0x00aa88:0x238bec),.84)
   }
 }
 if(mode==='walk')renderer.shadowMap.needsUpdate=true
 enclosed.visible=mode==='walk'&&!solo
 context.children.forEach(o=>{
   o.material.color.set(o.material.userData.initial)
   if(power)o.material.color.lerp(new T.Color(0xc5d3da),.7)
 })
 context.visible=mode!=='walk'&&mode!=='structure'&&!solo
 $('#related').setAttribute('aria-pressed',links)
 $('#hint').textContent=mode==='walk'?'Drag to look · W / S or scroll to move · Esc to exit':mode==='plan'?'Right drag to pan · Scroll to zoom':'Drag to orbit · Right drag to pan · Scroll to zoom'
 $('#status').innerHTML=items.length+' components &nbsp; / &nbsp; '+model.edges.length+' relationships <span>Metres &nbsp; · &nbsp; '+(mode==='structure'?'Partial structural example':'52 seats · 13 rows')+'</span>'
 const rows={'Centre X':m.pos[0].toFixed(3)+' m','Deck Y':m.pos[1].toFixed(3)+' m','Deck Z':m.pos[2].toFixed(3)+' m',...m.props}
 if(m.placementOrigin)rows['Origin X']=m.placementOrigin[0].toFixed(3)+' m'
 if(['Seats','Galleys','Lavatories','Passages'].includes(m.kind))rows['L × W × H']=m.size.join(' × ')+' m'
 $('#info').innerHTML='<h3>'+m.kind+'</h3><h2>'+m.title+'</h2><code>'+m.id+'</code><div class="row"><button id="focus">Focus</button><button id="solo">'+(solo?'Show all':'Isolate')+'</button></div><dl>'+Object.entries(rows).map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl><hr><h3>Relationships · '+near.length+'</h3><div id="links"></div><hr><h3>Source</h3><code>'+m.source+'<br>'+m.tag+'</code><p>Spatial matches describe proximity only. Geometry is illustrative.</p>'
 if(power){
   circuit.draw($('#schematic'),current,trace.active,select)
   $('#status span').textContent='Synthetic electrical system · 26 lights'
   $('#info p').textContent='Illustrative routes and equipment. No physical wiring is specified in the CPACS cabin.'
   const route=document.createElement('div')
   route.id='route'
   const loads=trace.downstream.filter(id=>model.nodes[id].kind==='Lights')
   route.innerHTML='<hr><h3>Supply path · synthetic</h3>'
   for(const id of trace.path){
     const button=document.createElement('button')
     button.classList.toggle('active',id===current)
     button.textContent=model.nodes[id].title
     button.onclick=()=>select(id)
     route.append(button)
   }
   if(loads.length)route.insertAdjacentHTML('beforeend','<p>'+loads.length+' downstream light'+(loads.length===1?'':'s')+'</p>')
   $('#info .row').after(route)
   $('#solo').textContent=solo?'Show all':'Trace only'
 }
 $('#focus').onclick=focus;$('#solo').onclick=()=>{solo=!solo;links=false;update();if(!power&&solo)focus();else fit()}
 for(const e of near){
   const b=document.createElement('button'),n=model.nodes[e.id]
   b.innerHTML='<div>'+e.rel+'<small>'+e.evidence+'</small></div><span>'+(n?n.title+' ›':e.id+' +')+'</span>'
   b.onclick=()=>{
     if(n){select(n.id,!n.system);$('#info').scrollTop=0;return}
     const next=b.nextElementSibling
     if(next?.className==='definition'){next.remove();return}
     const d=document.createElement('div');d.className='definition'
     const def=model.definitions[e.id]
     d.innerHTML='<p>'+def.name+' · '+def.tag+'</p>'
     for(const peer of neighbors(e.id)){
       const btn=document.createElement('button');btn.textContent=model.nodes[peer.id].title
       btn.onclick=()=>select(peer.id,true);d.append(btn)
     }
     b.after(d)
   }
   $('#links').append(b)
 }
 const technical=document.createElement('details')
 technical.innerHTML='<summary>Dimensions and source</summary>'
 const properties=$('#info dl')
 const source=$('#info #links').nextElementSibling
 technical.append(properties,source,source.nextElementSibling,source.nextElementSibling.nextElementSibling)
 $('#info').append(technical)
 ui?.applyLayers()
 dirty=true
}
function zoom(k){
 if(mode==='walk'){cam.position.x=T.MathUtils.clamp(cam.position.x+(k<1?.38:-.38)*(Math.cos(heading)<0?-1:1),1.1,14.2);walkLook();return}
 cam.position.sub(controls.target).multiplyScalar(k).add(controls.target);controls.update()
}
$('#plus').onclick=()=>zoom(.8);$('#minus').onclick=()=>zoom(1.25)
$('#fit').onclick=()=>{if(monitoring())return fit();solo=false;update();fit()}
$('#related').onclick=()=>{links=!links;update()}
$('#reset').onclick=()=>{ui?.clear();current=baseSelection='mainDeck_row7L';$('#tree').replaceChildren();$('#search').value='';setMode('orbit');$('#info').scrollTop=0}
for(const b of $('#workspace').children)b.onclick=()=>ui.navigate(()=>openWorkspace(b.dataset.workspace))
for(const b of document.querySelectorAll('#subnav [data-mode]'))b.onclick=()=>{
 if(b.dataset.mode==='systems')ui.system(b.dataset.focus||'')
 else ui.navigate(()=>setMode(b.dataset.mode,b.dataset.mode==='status'))
}
$('#about').onclick=()=>$('#notes').showModal()
$('#export').href=URL.createObjectURL(new Blob([JSON.stringify(model,null,2)],{type:'application/json'}))
const ray=new T.Raycaster(),tag=$('#tag')
function hit(e){
 const r=canvas.getBoundingClientRect()
 if(passengerScene()){
   ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},cam)
   return explorer.pick(ray)
 }
 const targets=Object.values(groups).filter(g=>g.visible&&(!(isSystem(mode)||monitoring())||model.nodes[g.name].system||mode==='status'&&model.nodes[g.name].kind==='Seats'))
 if(statusParts.visible)targets.push(...statusParts.children.filter(g=>g.visible))
 function pick(dx,dy,objects){
   ray.setFromCamera({x:2*(e.clientX+dx-r.left)/r.width-1,y:1-2*(e.clientY+dy-r.top)/r.height},cam)
   const hit=ray.intersectObjects(objects,true).find(hit=>hit.object.visible&&hit.object.parent.visible)
   if(mode==='walk'&&enclosed.visible&&explorer.installed.visible){
     const vent=explorer.walkPick(ray)
     if(vent&&(!hit||vent.distance<hit.distance))return vent.object.parent.name
   }
   return hit?.object.parent.name
 }
 const direct=pick(0,0,targets)
 if(direct||!(isSystem(mode)||monitoring()))return direct
 // Small screen-space allowance for narrow cable segments. Direct hits take priority.
 const wires=targets.filter(g=>model.nodes[g.name]?.route)
 for(let d=1;d<=4;d++){
   const near=pick(0,d,wires)||pick(0,-d,wires)||pick(d,0,wires)||pick(-d,0,wires)
   if(near)return near
 }
}
let start
canvas.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY];tag.style.display='none';canvas.setPointerCapture(e.pointerId)})
canvas.addEventListener('pointermove',e=>{
 if(start&&mode==='walk'){heading+=e.movementX*.005;pitch=T.MathUtils.clamp(pitch-e.movementY*.005,-1.4,1.4);walkLook()}
 if(start)return
 const id=hit(e);tag.style.display=id?'block':'none'
 if(id){tag.textContent=explorer.label(id)||model.nodes[id]?.title||id;tag.style.left=Math.max(0,Math.min(e.offsetX+12,canvas.clientWidth-160))+'px';tag.style.top=e.offsetY+12+'px'}
})
canvas.onpointerleave=()=>tag.style.display='none'
canvas.onpointercancel=()=>start=null
canvas.addEventListener('pointerup',e=>{
 if(start&&e.button===0&&Math.hypot(start[0]-e.clientX,start[1]-e.clientY)<4)ui.select(hit(e))
 start=null
})
canvas.ondblclick=e=>ui.select(hit(e),true)
canvas.addEventListener('wheel',e=>{if(mode==='walk'){e.preventDefault();zoom(e.deltaY<0?.8:1.2)}},{passive:false})
window.onkeydown=e=>{
 if($('dialog[open]')||ui.escape(e)||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
 if(e.key==='Escape')setMode('orbit')
 if(mode==='walk'&&!e.target.closest?.('#explorer,#viewbar,#layerList')){
   if(['w','ArrowUp'].includes(e.key))zoom(.8)
   if(['s','ArrowDown'].includes(e.key))zoom(1.2)
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){heading+=e.key==='ArrowLeft'?-.12:.12;walkLook()}
 }
}
controls.addEventListener('change',()=>dirty=true)
function resize(){
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
 if(ui){
   ui.frameSpace()
   if(mode==='systems'&&!explorer.id)fit()
 }
 dirty=true
}
let ui
new ResizeObserver(resize).observe(canvas)
resize();setMode('systems')

$('#viewbar').prepend($('#workspace'))
ui=interfaceControls(model,explorer,cam,controls,{
 get monitoring(){return monitoring()},get mode(){return mode},get space(){return workspaceFor(mode)},get current(){return current},setMode,select,fit,redraw(){dirty=true},
 reset(){current=baseSelection='mainDeck_row7L';setMode('orbit');ui.sync()},
 preview(id){
   if(mode==='systems'){
     explorer.select('')
     explorer.geometry.highlight([id])
   }else{
     for(const n of items)groups[n.id].visible=!n.system&&!structural(n)&&!explorer.geometry.state.localLayers.has('Furnishings')&&!explorer.geometry.state.hidden.has(n.id)
   }
   dirty=true
 },
 highlight(ids){
   if(mode==='systems')return explorer.highlight(ids)
   const set=new Set(ids)
   for(const [id,g] of Object.entries(groups)){
     for(const mesh of g.children)mesh.material.emissive.set(set.has(id)?0x31569c:0)
   }
   dirty=true
 },
 layers(){
   if(monitoring()&&!monitorView.lighting)return explorer.layers()
   if(mode==='structure')return ['Structure']
   if(mode==='walk')return ['Shell','Furnishings','Overhead services']
   if(mode==='status')return ['Shell','Furnishings','Lighting and electrical','Wiring','Overhead services','Entertainment equipment']
   return isSystem(mode)||monitoring()?['Shell','Furnishings','Lighting and electrical','Wiring']:['Shell','Furnishings']
 },
 applyLayers(){
   if(passengerScene())return
   const {localLayers,hidden,reveal}=explorer.geometry.state
   const allowed=name=>!localLayers.has(name)
   context.visible&&=allowed('Shell')
   enclosed.visible&&=allowed('Shell')
   explorer.installed.visible=allowed('Overhead services')
   for(const n of items){
     const name=structural(n)?'Structure':n.route?'Wiring':n.system?'Lighting and electrical':'Furnishings'
     groups[n.id].visible&&=(allowed(name)||reveal===n.id)&&!hidden.has(n.id)
   }
   dirty=true
 },
 visibility(){
   if(monitoring())monitorView.draw()
   else if(mode==='systems')explorer.applyLayers()
   else update()
   dirty=true
 }
})
renderer.setAnimationLoop(()=>{if(dirty){renderer.render(passengerScene()?explorer.world:scene,cam);dirty=false}})

quickTour(step=>{
  ui.clear()
  if($('#explorer').matches('.open'))$('#closeParts').click()
  explorer.geometry.state.systems.clear()
  current='mainDeck_row7L'
  if(step<=1){
    setMode('systems')
    explorer.select('')
    if(step)ui.system('all')
    ui.sync()
    fit()
  }else if(step===2){
    setMode('diagram',true)
    ui.select('IFE-7A',true)
    if(innerWidth<=760)$('#closeInfo').click()
  }else if(step===3)setMode('plan')
  else {
    setMode('status',true)
    monitorView.progress()
    if(step===5)monitorView.example()
  }
  lastView.manufacturing='status'
})
