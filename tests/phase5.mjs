import assert from 'node:assert/strict'
import model from '../data/aircraft.json' with {type:'json'}
import {systemGraph} from '../src/systemGraph.mjs'
import {cabinState} from '../src/cabin.mjs'
import {identities,indexById,validateWork} from '../src/identity.mjs'

const graph=systemGraph(model)
const index=identities(model,graph)
const tasks=indexById(Object.values(model.manufacturing.tasks))
const edges=model.manufacturing.precedence
const prerequisites=validateWork(tasks,edges,index.parts)
assert.equal(tasks.size,250)
assert.equal(new Set([...cabinState(model).lights.values()].flatMap(l=>l.order)).size,216)
assert.equal(index.links.get('W-LT-07L').source,'J-FL')
assert.equal(index.links.get('W-LT-07L').target,'LT-07L')
assert.deepEqual(graph.edges.filter(e=>e.target==='IFE-7A').map(e=>e.medium).sort(),['data','power'])
assert.equal(prerequisites.get('join:W-LT-07L').length,3)
assert.throws(()=>indexById([{id:'A'},{id:'A'}]))
assert.throws(()=>identities(model,{...graph,edges:[{id:'bad',source:'absent',target:'PDU'}]}))
assert.throws(()=>validateWork(tasks,[...edges,{before:'close:W-LT-07L',after:'join:W-LT-07L',basis:'test',why:'cycle'}],index.parts),/cycle/)
console.log('Phase 5 identities and work graph passed')
import {pathsFor} from '../src/diagram.mjs'
const paths=pathsFor(graph,'IFE-7A')
assert.deepEqual(paths.map(p=>p.upstream[0].source),['BUS','MEDIA'])
assert.equal(pathsFor(graph,'IFE-7A','data').length,1)
assert.equal(pathsFor(graph,'J-FL','power',true)[0].branches.length,6)
assert.equal(pathsFor(graph,'W-LT-07L')[0].upstream.at(-1).id,'W-LT-07L')
console.log('Phase 5 diagram paths passed')
import {workPlan,evaluate} from '../src/work.mjs'
const plan=workPlan(model,index)
const join='join:W-LT-07L'
const records=new Map([[join,{status:'pending'}],...plan.prerequisites.get(join).map(e=>[e.before,{status:'accepted'}])])
const evaluateNow=()=>evaluate(plan,records,'2026-12-30T12:00:00Z')
assert.equal(evaluateNow().get(join).state,'Unknown')
records.set(plan.materials.get(join),{status:'missing'})
assert.equal(evaluateNow().get(join).state,'Blocked')
records.set(plan.materials.get(join),{status:'received'})
assert.equal(evaluateNow().get(join).state,'Ready')
assert.deepEqual(plan.affected(join),['inspect:W-LT-07L','close:W-LT-07L'])
assert.equal(plan.scope.get('IFE-7A').size,5)
assert.equal(plan.scope.get('J-FL').size,58)
assert.equal(plan.applicable.size,536)
console.log('Phase 5 work rules passed')
import {createFeed} from '../src/feed.mjs'
import sample from '../data/status/snapshot.json' with {type:'json'}
import receipt from '../data/status/receipt.json' with {type:'json'}
const feed=createFeed(plan,()=>Date.parse('2026-12-30T12:16:00Z'))
feed.apply(sample)
const current=()=>evaluate(plan,feed.records,feed.asOf)
assert.equal(current().get(join).late,120)
assert.equal(current().get('close:W-LT-06L').state,'Blocked')
assert.equal(current().get('close:W-LT-05L').state,'Accepted')
assert.equal(current().get('mount:mainDeck_row7L').state,'Ready')
assert.equal(current().get('connect:data/ZONE-FL/SEB-7L').state,'Blocked')
assert.equal(current().get('join:W-LT-04L').state,'Ready')
assert.throws(()=>feed.apply({...receipt,aircraft:'different'}))
assert.throws(()=>feed.apply({...receipt,records:[...receipt.records,{id:'bad'}]}))
assert.equal(current().get(join).state,'Blocked')
assert.equal(feed.apply(receipt,true),true)
assert.equal(feed.apply(receipt,true),false)
assert.throws(()=>feed.apply({...receipt,source:'different'}))
assert.equal(current().get(join).state,'Ready')
assert.equal(current().get('inspect:W-LT-07L').state,'Blocked')
assert.equal(feed.stale(),false)
assert.equal(feed.stale(feed.records.get(join)),true)
assert.throws(()=>feed.apply({...receipt,revision:4,id:'gap'}),/gap/)
assert.equal(feed.gap,true)
assert.throws(()=>feed.apply({...receipt,revision:3,base:2,id:'next'}),/Snapshot/)
feed.apply({...sample,revision:5,id:'recover',observed:receipt.observed,recorded:receipt.recorded,records:[...sample.records.filter(r=>r.id!==receipt.records[0].id),...receipt.records]})
assert.equal(feed.gap,false)
console.log('Phase 5 feed checks passed')
const held=feed.records.get('finding:close:W-LT-06L')
const resubmit={...receipt,id:'inspection-6',base:5,revision:6,records:[{...held,status:'passed',observed:receipt.observed}]}
feed.apply(resubmit,true)
assert.equal(current().get('close:W-LT-06L').state,'Blocked')
const inspect=feed.records.get('inspect:W-LT-06L')
feed.apply({...resubmit,id:'inspection-7',revision:7,base:6,records:[{...inspect,status:'accepted',finished:receipt.observed,observed:receipt.observed}]},true)
assert.equal(current().get('close:W-LT-06L').state,'Ready')
assert.equal(current().get('close:W-LT-06L').finding.hours,2)
const totals=Object.fromEntries(['Accepted','Ready','Blocked','Active','Unknown'].map(state=>[state,[...evaluate(plan,indexById(sample.records),sample.observed).values()].filter(r=>r.state===state).length]))
assert.deepEqual(totals,{Accepted:367,Ready:64,Blocked:77,Active:1,Unknown:27})
console.log('Reinspection and sample totals passed')
const duplicate=createFeed(plan)
duplicate.apply(sample)
assert.throws(()=>duplicate.apply({...sample,recorded:'2026-12-30T13:00:00Z'}),/Conflicting/)
assert.throws(()=>duplicate.apply({...receipt,configuration:'wrong'}),/Wrong build/)
assert.throws(()=>duplicate.apply({...receipt,records:[{...receipt.records[0],observed:'2026-12-30T11:59:00Z'}]}),/Older observation/)
assert.throws(()=>duplicate.apply({...receipt,records:[{...held,status:'open'},{...feed.records.get('close:W-LT-06L'),status:'accepted',finished:sample.observed}]}),/Closure under hold/)
assert.equal(duplicate.report.revision,1)
assert.equal(duplicate.receipt,null)
assert.deepEqual(duplicate.records,indexById(sample.records))
console.log('Report identity, atomicity and closure checks passed')
import {diagramGroups} from '../src/diagram.mjs'
assert.equal(diagramGroups(graph).length,5)
for(const [key,types] of [['CALL-7A',['power','call']],['MASK-7A',['oxygen','release','houses']],['VENT-7A',['supply']],['GR-7L',['return']]]){
  assert.deepEqual(pathsFor(graph,key).map(p=>p.type),types)
}
assert.equal(pathsFor(graph,'CALL-7A','call')[0].outgoing.at(-1).target,'ATT')
assert.equal(pathsFor(graph,'GR-7L','return')[0].outgoing.at(-1).target,'MIX')
assert.equal(pathsFor(graph,'VENT-7A','supply')[0].upstream[0].source,'PACK')
for(const edge of graph.edges){
  const path=pathsFor(graph,edge.id,edge.medium,true)[0]
  assert.ok(path&&[...path.upstream,...path.outgoing].includes(edge),edge.id)
}
console.log('All diagram links reconciled')
assert.equal(plan.packages.size,26)
assert.equal(new Set([...plan.packages.values()].flatMap(p=>p.ids)).size,494)
assert.equal([...plan.locations.values()].filter(l=>l.row===null).length,42)
for(const unit of Object.values(model.psu.rows)){
  assert.equal(plan.scope.get(unit.host).size,5)
  assert.equal(plan.scope.get(unit.id).size,6)
  for(const seat of unit.seats)for(const key of ['call','mask','vent','lamp'])assert.ok(plan.scope.has(seat[key]))
}
assert.equal(evaluate(plan,indexById(sample.records),sample.observed).get('join:W-LT-03R').late,65)
assert.equal(evaluate(plan,indexById(sample.records),sample.observed).get('return:PSU-13R').state,'Unknown')
console.log('Cabin work coverage passed')
import {summarize,aggregate} from '../src/analytics.mjs'
const baseline=evaluate(plan,indexById(sample.records),sample.observed)
const cabinTotals=summarize(plan,baseline,plan.applicable)
for(const dimension of ['row','side','zone','system']){
  const groups=aggregate(plan,baseline,dimension)
  for(const key of ['count','accepted','reported','open','hours','cycles','affected','inspected','historical','overdue','planned','booked']){
    assert.equal(groups.reduce((sum,g)=>sum+g[key],0),cabinTotals[key],dimension+' '+key)
  }
}
assert.equal(cabinTotals.hours,8.5)
assert.equal(cabinTotals.cycles,6)
assert.equal(cabinTotals.affected,5)
assert.equal(cabinTotals.open,1)
assert.equal(cabinTotals.historical,1)
assert.equal(summarize(plan,baseline,plan.packages.get('PSU-13R').ids).rate,null)
console.log('Cabin totals reconcile by row, side, zone and system')
import {compareBuilds} from '../src/configuration.mjs'
import alternate from '../data/status/alternate.json' with {type:'json'}
import reference from './seat-reference.json' with {type:'json'}
const comparison=compareBuilds(model,plan,alternate)
assert.equal(comparison.plan.applicable.size,537)
assert.equal(comparison.added.length,1)
assert.equal(comparison.links.length,2)
assert.equal(model.systems.devices['IFE-7A'].title,'Screen 7A')
assert.equal(plan.scope.get('IFE-7A').size,5)
assert.throws(()=>duplicate.apply(alternate),/Wrong build/)
assert.throws(()=>comparison.feed.apply(sample),/Wrong build/)
const revised=evaluate(comparison.plan,comparison.feed.records,comparison.feed.asOf)
assert.equal(revised.get('shield:data/ZONE-FL/SEB-7L').state,'Ready')
assert.equal(revised.get('check:data/ZONE-FL/SEB-7L').state,'Blocked')
for(const work of [plan,comparison.plan]){
  const generated=[...work.scope.get('IFE-7A')].flatMap(id=>work.prerequisites.get(id).map(e=>[e.before,e.after].join(' → ')))
  const expected=reference[work.configuration].map(pair=>pair.join(' → '))
  const missing=expected.filter(edge=>!generated.includes(edge))
  const extra=generated.filter(edge=>!expected.includes(edge))
  assert.deepEqual(missing,[])
  assert.deepEqual(extra,[])
  console.log(work.configuration,'missing',missing,'extra',extra)
}
