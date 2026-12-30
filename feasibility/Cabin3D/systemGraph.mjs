import {psuRoute} from './psuPath.mjs'
import {seatPath,rounded} from './seatPath.mjs'
export const functions={
 power:['Electrical power','#ffc078','Distribution, lighting and power feeds to passenger equipment.'],
 data:['Entertainment and connectivity','#83baff','Seatback displays, media equipment and the wired network.'],
 air:['Environmental control','#63c4ee','Supply air, passenger vents and the return network.'],
 call:['Cabin communication','#f68ed3','Attendant calls, controller and indication.'],
 oxygen:['Emergency oxygen','#efda6b','Local oxygen sources, masks and compartment release.']
}
export const media={
 power:['Wiring',0xffad43],data:['Data network',0x569eff],
 supply:['Ducts',0x37d3ef],return:['Ducts',0xa78df6],
 call:['Call signals',0xf065bb],oxygen:['Oxygen supply',0xffda55],release:['Release signals',0xff7966]
}
export const layers=[...new Set(Object.values(media).map(m=>m[0]))]
export function systemGraph(model){
 const devices=model.systems.devices
 const nodes={...devices,...model.air.units,...model.psu.parts}
 const points=new Map()
 for(const n of Object.values(nodes))if(n.center)points.set(n.id,n.center)
 // These are local attachment points on the illustrated PSU, in deck XYZ.
 for(const r of Object.values(model.psu.rows)){
   const [x,y,z]=r.center
   points.set(r.source,[x+.276,y,z+.14])
   points.set(r.lid,[x+.359,y,z-.01])
   r.seats.forEach((s,i)=>{
     const side=y+(i?.115:-.115)
     points.set(s.lamp,[x+.035,side,z])
     points.set(s.call,[x+.143,side,z])
     points.set(s.mask,[x+.27,side,z])
   })
 }
 const rows=new Map()
 for(const r of Object.values(model.psu.rows)){
   rows.set(r.lid,r)
   for(const seat of r.seats)for(const k of Object.values(seat))rows.set(k,r)
 }
 const edges=[]
 const membership=new Map()
 function include(id,key){
   if(!membership.has(id))membership.set(id,new Set())
   membership.get(id).add(key)
 }
 for(const [source,links] of Object.entries({systems:model.systems.links,psu:model.psu.links,air:model.air.ducts})){
   for(const link of links){
     const {source:a,target:b}=link
     const medium=link.medium||link.circuit
     const system=source==='air'?'air':['release','houses'].includes(medium)?'oxygen':medium
     const id=link.cable||[medium,a,b].join('/')
     const edge={...link,id,medium,system,origin:source,provenance:'Logical connection only'}
     include(a,system)
     include(b,system)
     if(link.cable)include(link.cable,system)
     if(link.route){
       edge.points=link.route
       edge.provenance='Existing modeled route'
     }else if(source==='psu'&&medium!=='houses'&&(rows.has(a)||rows.has(b))){
       const row=rows.get(a)||rows.get(b)
       const {world,kind}=psuRoute(edge,row)
       edge.service={host:row.id,kind}
       if(kind==='mask'){
         edge.points=world
         edge.provenance='Illustrative route'
       }else if(kind==='lamp'){
         const [x,y,z]=points.get(a)
         const [u,v,w]=world[0]
         edge.points=[points.get(a),[x,y,z-.09],[u,y,z-.09],[u,v,z-.09],...world]
         edge.provenance='Illustrative route'
       }else{
         const [x,y,z]=world[0]
         const lane=Math.sign(y)*(kind==='lid'?1.26:1.14)
         const run=[[.12,lane,1.72],[x,lane,1.72],[x,y,1.72]]
         edge.points=kind==='lid'?[...run,...world]:[...world.reverse(),...run.reverse()]
         edge.boundary=kind==='lid'?a:b
         edge.provenance='Illustrative route to boundary'
       }
     }else if(medium!=='houses'){
       const start=points.get(a),end=points.get(b)
       if(start&&end){
         edge.physical=seatPath(edge,devices,model.nodes)
         edge.points=edge.physical?.points||illustrative(edge,start,end)
         edge.provenance='Illustrative route'
       }else if(start||end){
         // Stop at an open routing boundary. The controller has no deck location.
         const p=start||end
         const [x,y,z]=p
         const side=Math.sign(y)||1
         const lane=medium==='release'?1.26:1.14
         const run=[p,[x,y,1.72],[x,side*lane,1.72],[.12,side*lane,1.72]]
         edge.points=start?run:run.reverse()
         edge.boundary=start?b:a
         edge.provenance='Illustrative route to boundary'
       }
     }
     edges.push(edge)
   }
 }
 splitTrunks(edges)
 // The communication equipment is also powered. Keep the feed in both views.
 for(const e of edges)if(e.medium==='power'&&['ATT','CALL-CTRL'].includes(e.target)){
   include(e.source,'call')
   e.secondary='call'
 }
 for(const r of Object.values(model.psu.rows))for(const group of ['power','air','call','oxygen'])include(r.id,group)
 function trace(id,medium){
   const result=new Set()
   const walk=(key,reverse)=>{
     for(const e of edges){
       if(e.medium!==medium||result.has(e)||(reverse?e.target:e.source)!==key)continue
       result.add(e)
       walk(reverse?e.source:e.target,reverse)
     }
   }
   walk(id,true)
   walk(id,false)
   return [...result]
 }
 return {nodes,points,edges,membership,trace}
}

function illustrative(e,a,b){
 const [x,y,z]=a,[u,v,w]=b
 const data=e.medium==='data'
 if(e.target.startsWith('ZONE-')){
   const sign=Math.sign(v)
   const height=data?1.86:1.94
   const riser=data?1.23:1.31
   const station=data?1.17:1.45
   return rounded([a,[station,y,height],[station,sign*riser,height],
     [station,sign*riser,-.19],[u,sign*riser,-.19],[u,v,-.19],b],.07)
 }
 const top=data?1.95:2.02
 const lane=data?-.3:-.22
 return [a,[x,y,top],[x,lane,top],[u,lane,top],[u,v,top],b]
}

// Insert the actual takeoff stations into each overlapping longitudinal
// deck span. This preserves the original direction and per-link identity.
function splitTrunks(edges){
 const groups=new Map()
 for(const e of edges){
   const deck=e.physical?.sections[0]
   if(deck?.owner!=='deck')continue
   const key=e.source+e.medium
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(e)
 }
 for(const group of groups.values()){
   const spans=[]
   for(const edge of group){
     const deck=edge.physical.sections[0]
     const i=deck.points.findIndex((p,j)=>j&&p[0]!==deck.points[j-1][0]&&p[1]===deck.points[j-1][1]&&p[2]===deck.points[j-1][2])
     if(i>0)spans.push({edge,deck,i,a:deck.points[i-1],b:deck.points[i]})
   }
   const stations=[...new Set(spans.flatMap(({a,b})=>[a[0],b[0]]))].sort((a,b)=>a-b)
   for(const {edge,deck,i,a,b} of spans){
     const splits=stations.filter(x=>x>Math.min(a[0],b[0])&&x<Math.max(a[0],b[0]))
     if(a[0]>b[0])splits.reverse()
     deck.points.splice(i,0,...splits.map(x=>[x,a[1],a[2]]))
     edge.points=edge.physical.points=edge.physical.sections.flatMap((s,j)=>s.points.slice(j?1:0))
   }
 }
}

// Identical runs share one segment. Each branch retains its original edge ID.
export function segmentsFor(edges){
 const map=new Map()
 for(const edge of edges){
   if(!edge.points)continue
   for(let i=1;i<edge.points.length;i++){
     const a=edge.points[i-1],b=edge.points[i]
     if(a.every((n,j)=>n===b[j]))continue
     const section=edge.physical?.sections.find(s=>s.points.includes(b))
     const owner=section?.owner
     const key=[edge.medium,owner,section?.flex,owner==='deck'?'deck':edge.physical?.host,edge.service?.host,...[a.join(','),b.join(',')].sort()].join('|')
     if(!map.has(key))map.set(key,{a,b,edges:[],section})
     map.get(key).edges.push(edge)
   }
 }
 return [...map.values()]
}
