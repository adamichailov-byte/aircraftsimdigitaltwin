import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {systemGraph,segmentsFor} from '../src/systemGraph.mjs'
const model=JSON.parse(readFileSync(new URL('../data/aircraft.json',import.meta.url)))
const before=JSON.stringify(model)
const graph=systemGraph(model)
const {edges,nodes,trace,membership}=graph
const segments=segmentsFor(edges)
const bundled=new Set(segments.filter(s=>s.edges.length>1).flatMap(s=>s.edges))
const ids=new Set()
const counts={}
for(const e of edges){
 assert.ok(nodes[e.source]&&nodes[e.target],e.id)
 assert.ok(!ids.has(e.id),e.id)
 ids.add(e.id)
 assert.ok(e.provenance)
 const key=e.origin+' '+e.medium
 const row=counts[key]??={total:0,supplied:0,generated:0,boundaries:0,logical:0,bundled:0}
 row.total++
 if(e.points){
   assert.ok(e.points.length>=2&&e.points.every(p=>p.length===3&&p.every(Number.isFinite)),e.id)
   assert.ok(segments.some(s=>s.edges.includes(e)),e.id)
   if(e.route){row.supplied++;assert.deepEqual(e.points,e.route)}
   else row.generated++
   if(e.boundary){
     assert.ok(!graph.points.has(e.boundary))
     row.boundaries++
   }
 }else{
   assert.ok(e.medium==='houses'||(!graph.points.has(e.source)&&!graph.points.has(e.target)))
   row.logical++
 }
 if(e.medium==='houses')assert.ok(!e.points)
 if(bundled.has(e))row.bundled++
}
for(const row of Object.values(model.psu.rows)){
 for(const {seat,lamp,vent,mask,call} of row.seats){
   const display='IFE-'+seat,usb='USB-'+seat
   assert.ok(membership.get(display).has('power')&&membership.get(display).has('data'))
   assert.ok(trace(display,'power').some(e=>e.source==='PDU'))
   assert.ok(trace(display,'data').some(e=>e.source==='MEDIA'))
   assert.ok(trace(usb,'power').some(e=>e.source==='PDU'))
   assert.equal(trace(usb,'data').length,0)
   assert.ok(trace(lamp,'power').some(e=>e.source===row.light))
   assert.ok(trace(vent,'supply').some(e=>e.source==='PACK'))
   assert.ok(trace(call,'call').some(e=>e.target==='ATT'))
   assert.ok(trace(mask,'oxygen').some(e=>e.source===row.source))
   assert.ok(trace(row.lid,'release').some(e=>e.source==='RELEASE'))
 }
}
// Independent clearances in host coordinates. Values describe the display
// model's free space, not an approved installation envelope.
const hosted=edges.filter(e=>e.physical)
const tally=(prefix,medium)=>hosted.filter(e=>e.target.startsWith(prefix)&&e.medium===medium).length
assert.deepEqual([tally('SEB-','power'),tally('SEB-','data'),tally('IFE-','power'),
 tally('IFE-','data'),tally('USB-','power'),tally('USB-','data')],[26,26,52,52,52,0])
assert.equal(new Set(hosted.map(e=>e.physical.host)).size,26)
assert.equal(Object.values(model.systems.devices).filter(n=>n.host).length,130)
let samples=0,clearance=Infinity
for(const e of hosted){
 const {host,sections}=e.physical
 const pos=model.nodes[host].pos
 const side=-Math.sign(pos[1])
 const local=p=>p.map((n,i)=>n-pos[i])
 const input=e.target.startsWith('SEB-')
 const owners=sections.map(s=>s.owner)
 assert.deepEqual(owners,input?['deck','deck','frame','frame']:[e.source,e.source,'frame','frame','shell','shell'])
 for(const [i,s] of sections.entries()){
   if(i)assert.deepEqual(s.points[0],sections[i-1].points.at(-1))
   if(s.flex)assert.equal(s.flex,sections[i+1]?.owner||e.target)
   for(let j=1;j<s.points.length;j++){
     const a=local(s.points[j-1]),b=local(s.points[j])
     const d=b.map((v,k)=>v-a[k])
     assert.ok(Math.hypot(...d)>1e-6,e.id+' duplicate')
     if(j>1){
       const prev=local(s.points[j-2])
       assert.ok(d.reduce((sum,v,k)=>sum+v*(a[k]-prev[k]),0)>-1e-8,e.id+' reversal')
     }
     for(let k=0;k<=8;k++){
       const [x,y,z]=a.map((v,i)=>v+d[i]*k/8)
       if(s.owner==='deck')continue
       assert.ok(Math.abs(y+pos[1])>.29,e.id+' aisle')
       assert.ok(z<=.396||x>.206,e.id+' cushion')
       assert.ok(z<.49||z>.715||x<.28,e.id+' tray sweep')
       assert.ok(x<.325,e.id+' display face')
       if(s.owner==='frame'&&!s.flex)assert.ok(z>.02,e.id+' floor')
     }
   }
 }
 if(input){
   const leg=sections[2].points.map(local)
   for(const z of [.07,.10,.13,.16,.18]){
     const i=leg.findIndex(p=>p[2]>=z)
     assert.ok(i>0,e.id+' leg travel')
     const [x,y]=leg[i-1].map((v,k)=>v+(leg[i][k]-v)*(z-leg[i-1][2])/(leg[i][2]-leg[i-1][2]))
     const across=(x+.196-(z-.048)*.09/.262)*Math.cos(.331)
     const depth=side*y-.25
     const free=Math.min(.025-Math.abs(across),depth+.046,-.001-depth)-.004
     assert.ok(free>0,e.id+' outside leg channel')
     clearance=Math.min(clearance,free)
     samples++
   }
 }else{
   const points=sections[4].points.map(local)
   assert.ok(points.some(([x,y,z])=>z>.56&&z<.71&&Math.abs(y)>.36&&x<.27),e.id+' missing side channel')
   assert.ok(points.at(-1)[2]>.71)
 }
}
console.log(hosted.length,'hosted routes,',samples,'leg checks, minimum jacket clearance',clearance*1000,'mm')

assert.equal(JSON.stringify(model),before)
console.table(counts)
console.log(edges.length,'relationships,',segments.length,'segments,',bundled.size,'links sharing at least one segment')
