import assert from 'node:assert/strict'
import fs from 'node:fs'
import {designFor} from '../src/ontology/design.mjs'
import {derive} from '../src/precedence/rules.mjs'
const model=JSON.parse(fs.readFileSync('data/aircraft.json'))
const A=designFor(model)
const cable='W-LT-07L',join='join:'+cable
const without=(db,remove)=>({...db,assertions:()=>[...db.assertions()].filter(a=>!remove(a))})
const clean=without(A,a=>a.term==='precedes')
const result=derive(clean)
const parents=(r,id)=>r.edges.filter(e=>e.after===id).map(e=>e.before).sort()
assert.deepEqual(parents(result,join),['mount:J-FL','mount:LT-07L','retain:'+cable])
assert.deepEqual(parents(result,'inspect:'+cable),[join])
assert.deepEqual(parents(result,'close:'+cable),['inspect:'+cable])
assert.deepEqual(parents(result,'mount:J-FL'),['site:J-FL'])
const upstream=new Set()
function visit(id){
  for(const p of parents(result,id))if(!upstream.has(p)){upstream.add(p);visit(p)}
}
visit(join)
assert.equal(upstream.size,7)
const broken=derive(without(clean,a=>a.term==='endsAt'&&A.entity(a.subject).id===cable))
assert.ok(broken.gaps.some(g=>g.subject===cable))
assert.ok(!parents(broken,join).includes('mount:LT-07L'))
assert.ok(result.edges.every(e=>e.proofs.every(p=>p.assertions.length&&p.version)))
console.log('Cable join and missing interface checks passed')

const B=designFor(model,'RA-52-B')
const signature=e=>e.before+' > '+e.after
const baseline=db=>[...db.assertions()].filter(a=>a.term==='precedes')
  .map(a=>({before:db.entity(a.subject).id,after:db.entity(a.object).id}))
for(const db of [A,B]){
  const r=derive(without(db,a=>a.term==='precedes'))
  assert.deepEqual(r.gaps,[])
  assert.deepEqual(r.edges.map(signature).sort(),baseline(db).map(signature).sort())
  const count=prefix=>r.edges.filter(e=>prefix.includes(e.proofs[0].rule[0])).length
  assert.equal(count('FW'),249)
  assert.equal(count('S'),db===A?104:105)
  assert.equal(count('P'),104)
  assert.equal(r.edges.filter(e=>e.proofs[0].rule==='P4'&&e.proofs.length===2).length,26)
  assert.equal(parents(r,'return:PSU-7L').length,0)
  assert.deepEqual(parents(r,'check:data/ZONE-FL/SEB-7L'),[(db===A?'connect':'shield')+':data/ZONE-FL/SEB-7L'])
}
const removedShield=derive(without(B,a=>B.entity(a.subject).id.startsWith('shield:')))
assert.deepEqual(parents(removedShield,'check:data/ZONE-FL/SEB-7L'),[])
assert.ok(removedShield.gaps.length)
const noMask=derive(without(A,a=>a.term==='storedBehind'&&A.entity(a.subject).id==='MASK-7A'))
assert.deepEqual(parents(noMask,'release:PSU-7L'),[])
assert.equal(noMask.edges.length,508)
console.log('All A and B pairs matched. Shield and mask counterexamples passed')

import {compare,orderFor,walk,explainOrder} from '../src/precedence/graph.mjs'
import {seatAttachments} from '../src/ontology/queries.mjs'
import {workPlan} from '../src/work.mjs'
import {systemGraph} from '../src/systemGraph.mjs'
import {identities} from '../src/identity.mjs'
import {createFeed} from '../src/feed.mjs'
import {observations} from '../src/ontology/work.mjs'
const actual=baseline(A)
assert.equal(compare(result,actual).matched.length,509)
assert.equal(compare(result,actual.slice(1)).proposalOnly.length,1)
const reverse={before:join,after:'mount:J-FL'}
const conflict=compare(result,[reverse])
assert.equal(conflict.reversed.length,1)
assert.equal(conflict.cycles.union.length,2)
assert.equal(conflict.cycles.union.flatMap(e=>e.proofs||[]).length,1)
const extra={before:'site:J-FL',after:join}
assert.ok(compare(result,[...actual,extra]).redundant.some(e=>signature(e)===signature(extra)))
assert.ok(compare(result,[{before:join,after:'site:J-FL'}]).cycles.union.length===3)
assert.deepEqual(derive({...clean,assertions:()=>[...clean.assertions()].reverse()}),result)
assert.deepEqual(orderFor(A).edges,result.edges)
assert.equal(orderFor(A),orderFor(A))
assert.equal(walk(result,join).size,7)
assert.equal(walk(result,join,true).size,2)
const seats=[...A.entities()].filter(n=>n.properties.kind==='Seats')
assert.equal(seats.length,26)
for(const db of [A,B]){
  const counts={forward:0,source:0,aft:0},slots=new Set(),seenRails=new Map()
  const orders=orderFor(db)
  const railOrders=orders.edges.filter(e=>e.proofs[0].rule==='R1')
  assert.equal(railOrders.length,52)
  for(const seat of seats){
    const key=db.ref('occurrence',seat.id)
    const row=seat.id.slice(12,-1),side=seat.id.at(-1)
    const expected=['1','2'].map(i=>'install:Fuselage_paxRail'+side+i)
    const after='mount:'+seat.id
    assert.deepEqual(parents(orders,after),expected)
    const info=seatAttachments(db,key)
    assert.equal(info.feet.length,4)
    assert.equal(info.rails.length,2)
    for(const entry of info.mappings){
      assert.equal(entry.interfaces.length,1)
      const link=entry.interfaces[0]
      const q=db.assertion(link.assertion).qualifiers
      const code=db.entity(entry.foot).properties.slot.split('-')[0]
      const lane={A:'L2',B:'L1',C:'R1',D:'R2'}[code.at(-1)]
      assert.equal(code.slice(0,-1),row)
      assert.equal(lane[0],side)
      assert.equal(db.entity(link.target).id,'Fuselage_paxRail'+lane)
      assert.equal(q.seat,code)
      assert.equal(q.point[1],model.nodes[q.rail].pos[1])
      assert.ok(Math.abs(q.point[0]-seat.properties.pos[0]-(q.end==='front'?-.196:.196))<1e-6)
      assert.equal(q.span,q.point[0]<2.4?'forward':q.point[0]>4.9?'aft':'source')
      counts[q.span]++
      slots.add(q.interface)
      seenRails.set(q.rail,(seenRails.get(q.rail)||0)+1)
      const edge=railOrders.find(e=>e.after===after&&e.before==='install:'+q.rail)
      assert.equal(edge.proofs.length,2)
      assert.equal(edge.proofs.filter(p=>p.assertions.includes(link.assertion)).length,1)
    }
  }
  assert.deepEqual(counts,{forward:4,source:24,aft:76})
  assert.equal(slots.size,104)
  assert.deepEqual([...seenRails.values()],[26,26,26,26])
  assert.equal([...walk(orders,'install:Fuselage_paxRailL1',true).keys()].filter(id=>id.startsWith('mount:')).length,13)
}
const binding=[...A.assertions()].find(a=>a.term==='mountedOn'&&a.qualifiers.interface==='RA52/7A/front')
const wrong={...binding,id:'wrong-side',object:A.ref('occurrence','Fuselage_paxRailR1')}
const altered=rows=>({...A,assertions:()=>[...A.assertions()].filter(a=>a!==binding).concat(rows)})
for(const broken of [without(A,a=>a.term==='seatedIn'&&a.subject===binding.subject),altered([]),altered([wrong]),altered([binding,wrong]),
  altered([{...binding,qualifiers:{...binding.qualifiers,point:[0,0,0]}}]),
  without(A,a=>a.term==='actsOn'&&A.entity(a.subject).id==='install:Fuselage_paxRailL1')]){
  const r=derive(broken)
  assert.deepEqual(parents(r,'mount:mainDeck_row7L'),[])
  assert.ok(r.gaps.some(g=>g.task==='mount:mainDeck_row7L'))
  assert.equal(parents(r,'mount:mainDeck_row7R').length,2)
}
console.log('104 distinct foot interfaces and 52 rail orders verified per configuration')
const plan=workPlan(model,identities(model,systemGraph(model)))
const feed=createFeed(plan,()=>Date.parse('2026-12-30T12:16:00Z'))
const read=file=>JSON.parse(fs.readFileSync('data/status/'+file+'.json'))
feed.apply(read('snapshot'))
for(const count of [64,65]){
  const build=observations(A,plan,feed)
  const report=explainOrder(A,join,build)
  assert.equal(report.parents.length,3)
  assert.equal(report.ancestors.length,7)
  assert.equal(report.state.state,count===64?'Blocked':'Ready')
  assert.equal(report.parallel.includes('inspect:'+cable),false)
  const states=result.tasks.map(id=>build.state(id).state)
  assert.equal(states.filter(s=>s==='Ready').length,count)
  assert.equal(states.filter(s=>s==='Accepted').length,371)
  assert.deepEqual(orderFor(A).edges,result.edges)
  if(count===64)feed.apply(read('receipt'),true)
}
assert.throws(()=>explainOrder(B,join,observations(A,plan,feed)),/configuration/)
console.log('Graph diagnostics, evidence sensitivity, support fixtures and status isolation passed')

for(const [term,subject,after] of [
  ['hostedByPair','SEB-7L','connect:data/ZONE-FL/SEB-7L'],
  ['coveredBy',cable,'close:'+cable],
  ['targetEndOf',cable,join],
  ['partOf','CALL-7A','call:PSU-7L']
]){
  const changed=derive(without(A,a=>a.term===term&&A.entity(a.subject).id===subject))
  assert.ok(parents(changed,after).length<parents(result,after).length)
  assert.ok(changed.gaps.length)
  assert.deepEqual(parents(changed,'join:W-LT-10R'),parents(result,'join:W-LT-10R'))
}
assert.deepEqual(orderFor(B).comparison.cycles.union,[])
assert.deepEqual(orderFor(A).comparison.cycles.union,[])
const gap={...read('receipt'),id:'gap',base:3,revision:4}
assert.throws(()=>feed.apply(gap,true),/gap/)
assert.equal(explainOrder(A,join,observations(A,plan,feed)).state.gap,true)
assert.equal(explainOrder(A,'mount:mainDeck_row2L').complete,true)
for(const db of [A,B])for(const edge of orderFor(db).edges)for(const proof of edge.proofs){
  for(const id of proof.assertions){
    const row=db.assertion(id)
    assert.notEqual(row.term,'precedes')
    for(const source of row.evidence)if(source.artifact==='data/aircraft.json'){
      assert.ok(source.locator.slice(1).split('/').reduce((v,k)=>v?.[k],model)!=null,source.locator)
    }
  }
}
console.log('Localized mutations and source paths verified')

const seatTask='mount:mainDeck_row7L'
const railTask='install:Fuselage_paxRailL1'
for(const status of ['missing','pending','accepted']){
  const snapshot=read('snapshot')
  if(status==='missing')snapshot.records=snapshot.records.filter(r=>r.id!==railTask)
  if(status==='pending'){
    const row=snapshot.records.find(r=>r.id===railTask)
    row.status='pending'
    delete row.finished
  }
  const simulated=createFeed(plan)
  simulated.apply(snapshot)
  const build=observations(A,plan,simulated)
  const report=explainOrder(A,seatTask,build)
  assert.equal(report.state.state,{missing:'Unknown',pending:'Blocked',accepted:'Ready'}[status])
  assert.equal(report.unmet.length,status==='accepted'?0:1)
  assert.equal(report.parents.length,2)
  assert.equal(build.state('connect:data/ZONE-FL/SEB-7L').state,'Blocked')
  assert.equal(explainOrder(A,'mount:mainDeck_row2L',build).inconsistent,status!=='accepted')
}
console.log('Missing, pending and accepted rail gates verified')
