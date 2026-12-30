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
     }else if(medium!=='houses'){
       const start=points.get(a),end=points.get(b)
       if(start&&end){
         edge.points=illustrative(edge,start,end,devices)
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

function illustrative(e,a,b,devices){
 const [x,y,z]=a,[u,v,w]=b
 const data=e.medium==='data'
 if(e.medium==='oxygen')return [a,[x,v,z],b]
 if(e.target.startsWith('READ-'))return [a,[u,y,z],[u,v,z],[u,v,w+.11],b]
 if(devices[e.source]?.host){
   const lane=u-.08-(data?.022:0)
   return [a,[lane,y,z],[lane,v,z],[lane,v,w],[u,v,w]]
 }
 if(e.target.startsWith('SEB-')||e.target.startsWith('ZONE-')){
   const floor=-.19-(data?.045:0)
   const lane=Math.sign(v)*(data?1.06:1.12)
   return [a,[x,y,floor],[x,lane,floor],[u,lane,floor],[u,v,floor],b]
 }
 const top=data?1.95:2.02
 const lane=data?-.3:-.22
 return [a,[x,y,top],[x,lane,top],[u,lane,top],[u,v,top],b]
}

// Identical runs share one segment. Each branch retains its original edge ID.
export function segmentsFor(edges){
 const map=new Map()
 for(const edge of edges){
   if(!edge.points)continue
   for(let i=1;i<edge.points.length;i++){
     const a=edge.points[i-1],b=edge.points[i]
     if(a.every((n,j)=>n===b[j]))continue
     const key=[edge.medium,...[a.join(','),b.join(',')].sort()].join('|')
     if(!map.has(key))map.set(key,{a,b,edges:[]})
     map.get(key).edges.push(edge)
   }
 }
 return [...map.values()]
}
