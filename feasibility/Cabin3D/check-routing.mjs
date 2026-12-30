import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {systemGraph,segmentsFor} from './systemGraph.mjs'
const model=JSON.parse(readFileSync(new URL('aircraft.json',import.meta.url)))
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
assert.equal(JSON.stringify(model),before)
console.table(counts)
console.log(edges.length,'relationships,',segments.length,'segments,',bundled.size,'links sharing at least one segment')
