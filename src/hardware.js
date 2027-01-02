import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const steel=0x728897, edge=0xafc1cb, ink=0x263c4a, teal=0x00796f, amber=0xf0ae38
const materials=new Map()
function mesh(g,geo,color,x,y,z){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.56,metalness:.18}))
 const m=new T.Mesh(geo,materials.get(color))
 m.position.set(x,y,z)
 g.add(m)
 return m
}
function plate(g,c,x,y,z,w,h,d,r=.002){
 return mesh(g,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
}
function pin(g,c,x,y,z,r,h){
 return mesh(g,new T.CylinderGeometry(r,r,h,20),c,x,y,z)
}
function bolt(g,x,y,z){
 pin(g,ink,x,y,z,.006,.002)
 pin(g,edge,x,y+.002,z,.0045,.003)
 plate(g,ink,x,y+.0036,z,.005,.0005,.001)
}
function cradle(g,f){
 const [w,d]=f.size
 plate(g,steel,0,-.009,0,w,.018,d)
 for(const sign of [-1,1]){
   plate(g,edge,sign*(w/2-.038),.015,0,.012,.04,d)
   plate(g,ink,0,-.029,sign*d*.32,w+.08,.026,.025)
   for(const side of [-1,1])bolt(g,sign*(w/2-.018),.001,side*d*.32)
 }
}
function saddle(g){
 plate(g,steel,0,-.032,0,.19,.015,.21)
 for(const side of [-1,1]){
   plate(g,edge,0,.006,side*.096,.19,.065,.017)
   const x=side*.05
   plate(g,ink,x,-.021,0,.026,.009,.125)
   const start=g.children.length
  const strap=mesh(g,new T.TorusGeometry(.024,.005,10,30,Math.PI),teal,x,0,0)
   strap.rotation.y=Math.PI/2
   for(const j of [-1,1]){
     plate(g,teal,x,-.009,j*.024,.013,.022,.009)
     plate(g,teal,x,-.014,j*.042,.021,.006,.04)
     bolt(g,x,-.010,j*.046)
   }
   for(const m of g.children.slice(start))m.userData.retainer=true
  for(const end of [-1,1])bolt(g,side*.078,.039,end*.096)
 }
}
function cover(g){
 // Hinge runs along local X at the far lip of the tray.
 plate(g,0x346077,0,0,.107,.199,.012,.214,.005)
 for(const face of [-1,1]){
   plate(g,0x244658,0,face*.006,.107,.164,.003,.165)
   for(const x of [-.074,.074])plate(g,edge,x,face*.009,.107,.005,.006,.154)
   plate(g,amber,0,face*.009,.163,.103,.003,.019)
   for(let i=-3;i<=3;i++)plate(g,ink,i*.013,face*.011,.163,.005,.001,.019).rotation.y=.4
   for(const z of [.055,.075,.095])plate(g,steel,0,face*.009,z,.099,.004,.005)
 }
 for(const x of [-.069,0,.069])pin(g,steel,x,0,0,.009,.055).rotation.z=Math.PI/2
 plate(g,ink,0,0,.215,.045,.015,.013)
}
export function hardware(model){
 const fixtures=model.manufacturing.hardware
 return {copy(id){
   const f=fixtures[id]
   const g=new T.Group(),[x,y,z]=f.center
   g.name=id;g.rotation.order='YXZ'
   g.position.set(x,z,y)
   if(f.axis==='Y')g.rotation.y=-Math.PI/2
   if(id.startsWith('CV-')){
     g.translateZ(-.107);g.position.y+=.054;cover(g)
   }else if(f.axis)saddle(g)
   else cradle(g,f)
   return g
 }}
}
