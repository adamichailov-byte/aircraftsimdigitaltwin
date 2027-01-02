import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {systemGraph} from '../src/systemGraph.mjs'
import {catalog} from '../src/catalog.js'
import {identities} from '../src/identity.mjs'
import {workPlan} from '../src/work.mjs'
const read=name=>JSON.parse(fs.readFileSync(new URL('../data/'+name+'.json',import.meta.url)))
const model=read('aircraft')
const graph=systemGraph(model)
const index=identities(model,graph)
const entries=catalog(model,graph).entries
const plan=workPlan(model,index)
const collections={nodes:model.nodes,definitions:model.definitions,edges:model.edges,
  ...model.systems, ...model.air, ...model.psu, ...model.manufacturing,
  modules:Object.values(model.interior.modules).flatMap(Object.values)}
const expected={nodes:122,definitions:9,edges:222,devices:170,units:192,parts:211,
  rows:26,modules:208,hardware:94,links:237,ducts:191,tasks:250,precedence:249,plans:63}
for(const [name,count] of Object.entries(expected)){
  const rows=Object.values(collections[name])
  assert.equal(rows.length,count,name)
  if(process.argv.includes('--inventory'))console.log(name,count,[...new Set(rows.flatMap(Object.keys))].sort().join(' '))
}
assert.equal(model.systems.links.length,254)
assert.equal(Object.keys(graph.nodes).length,573)
assert.equal(index.parts.size,663)
assert.equal(entries.size,897)
assert.equal(Object.keys(model.systems.devices).filter(id=>model.nodes[id]).length,32)
assert.equal(graph.edges.filter(edge=>entries.has(edge.id)).length,31)
assert.equal(new Set([...entries.keys(),...Object.keys(model.manufacturing.hardware),...Object.keys(model.definitions)]).size,1000)
for(const [file,hash] of Object.entries(model.sha256)){
  const xml=fs.readFileSync(new URL('../data/cpacs/'+file,import.meta.url))
  assert.equal(createHash('sha256').update(xml).digest('hex'),hash)
  for(const [id,item] of Object.entries({...model.nodes,...model.definitions})){
    if(item.source===file)assert.ok(xml.includes('uID="'+id+'"'),id)
  }
}
console.log('Inventory and CPACS source hashes verified')

import {createIndex,key,evidence,verifyProof} from '../src/ontology/index.mjs'
const proof=evidence('test','/a')
const trial=createIndex('RA-52-A')
const cable=trial.add('occurrence','W-LT-07L','Cable',{},proof)
trial.add('connection','W-LT-07L','Power',{source:'other',target:'W-LT-07L',medium:'power'},proof)
assert.equal(trial.resolve('W-LT-07L').status,'ambiguous')
assert.equal(trial.resolve('W-LT-07L','occurrence').key,cable)
assert.notEqual(key('RA-52-A','occurrence','IFE-7A'),key('RA-52-B','occurrence','IFE-7A'))
assert.throws(()=>trial.add('occurrence','W-LT-07L','Cable',{},proof),/Duplicate/)
const one=trial.add('definition','a','A',{},proof)
const two=trial.add('definition','b','B',{},proof)
const claim=trial.link(cable,'instanceOf',one,proof)
trial.link(cable,'instanceOf',one,evidence('test','/b'))
trial.link(cable,'instanceOf',two,proof)
assert.throws(()=>trial.link(one,'instanceOf',cable,proof),/Invalid/)
assert.throws(()=>trial.link(cable,'unknown',two,proof),/Invalid/)
assert.throws(()=>trial.finish(),/Incomplete transfer/)
const owner=trial.add('occurrence','other','Other',{},proof)
const transfer=trial.resolve('W-LT-07L','connection').key
const otherTrial=createIndex('test')
const item=otherTrial.add('occurrence','other','Other',{},proof)
const invalidPort=otherTrial.add('interface','input','Input',{direction:'in',owner:item,medium:'power'},proof)
const connection=otherTrial.add('connection','wire','Wire',{source:'other',medium:'power'},proof)
assert.throws(()=>otherTrial.link(connection,'startsAt',invalidPort,proof),/Reversed/)
for(const [direction,target,term] of [['out',owner,'startsAt'],['in',cable,'endsAt']]){
  const port=trial.add('interface',direction,direction,{direction,owner:target,medium:'power'},proof)
  trial.link(transfer,term,port,proof)
}
const view=trial.finish()
assert.equal(view.assertion(claim).evidence.length,2)
assert.equal(view.conflicts().length,2)
assert.equal(view.neighbors(one,'hasInstance')[0].target,cable)
assert.throws(()=>verifyProof('a',()=>({evidence:[proof],premises:['a']})),/Cyclic/)
console.log('Typed identities, inverse lookup, evidence and conflicts passed')

import {cabin} from '../src/ontology/cabin.mjs'
const deckIndex=createIndex(plan.configuration)
cabin(deckIndex,model)
const deck=deckIndex.finish()
const features=(db,role)=>[...db.entities()].filter(n=>n.type==='feature'&&n.title===role)
for(const [name,count] of Object.entries({window:26,'bin front':24,'roof bay':24,'row placard':26,
  'EXIT sign':3,'end cap':2,armrest:78,foot:104,'tray leaf':52,'literature pocket':52})){
  assert.equal(features(deck,name).length,count,name)
}
assert.equal([...deck.coverage()].filter(r=>r.locator.startsWith('edges/')).length,222)
const targets=(db,id,term,type='occurrence')=>db.neighbors(db.resolve(id,type).key,term).map(n=>db.entity(n.target).id)
assert.deepEqual(targets(deck,'mainDeck_row2L','railBelow').sort(),['Fuselage_paxRailL1','Fuselage_paxRailL2'])
assert.deepEqual(targets(deck,'mainDeck_row7L','railBelow'),[])
assert.deepEqual(targets(deck,'mainDeck_row2L','mountedOn'),[])
assert.equal(targets(deck,'doubleSeat','hasInstance','definition').length,26)
assert.equal(deck.conflicts().length,0)
console.log('Deck, structure, locations and cabin feature counts passed')

import {services} from '../src/ontology/services.mjs'
const networkIndex=createIndex(plan.configuration)
cabin(networkIndex,model)
services(networkIndex,model,graph)
const network=networkIndex.finish()
const entitiesOf=(db,type)=>[...db.entities()].filter(n=>n.type===type)
assert.equal(entitiesOf(network,'connection').length,630)
assert.equal(entitiesOf(network,'interface').length,1260)
assert.equal(entitiesOf(network,'system').length,5)
assert.equal([...network.assertions()].filter(n=>n.term==='storedBehind').length,52)
assert.equal([...network.assertions()].filter(n=>n.term==='associatedWith'&&network.entity(n.subject).type==='module').length,260)
for(const edge of graph.edges){
  if(edge.medium==='houses')continue
  const item=network.entity(network.ref('connection',edge.id))
  assert.equal(item.properties.source,edge.source)
  assert.equal(item.properties.target,edge.target)
  assert.equal(item.properties.medium,edge.medium)
  assert.equal(targets(network,edge.id,'startsAt','connection').length,1)
  assert.equal(targets(network,edge.id,'endsAt','connection').length,1)
}
assert.equal(network.resolve('W-LT-07L').status,'ambiguous')
assert.equal(network.conflicts().length,0)
assert.deepEqual(targets(network,'SUP-L','suppliesAirTo').sort(),['T-7L','T-8L'])
assert.deepEqual(targets(network,'RET-L','collectsAirFrom').sort(),['R-8L','R-9L'])
assert.deepEqual(targets(network,'DOOR-7L','stores').sort(),['MASK-7A','MASK-7B'])
assert.deepEqual(targets(network,'O2-7L','suppliesOxygenTo').sort(),['MASK-7A','MASK-7B'])
assert.deepEqual(targets(network,'USB-7A','receivesContentFrom'),[])
assert.equal(targets(network,'IFE-7A/local-content-display','requiresService','function').length,2)
for(const seat of ['IFE-7A','USB-7A']){
  assert.deepEqual(targets(network,'power/SEB-7L/'+seat+'/out','usesSocket','interface'),['SEB-7L/socket/7A/power'])
}
console.log('Topology, services, aliases and shared logical endpoints passed')

import {media} from '../src/ontology/index.mjs'
for(const [medium,[forward,reverse]] of Object.entries(media)){
  const links=graph.edges.filter(e=>e.medium===medium)
  assert.equal([...network.assertions()].filter(a=>a.term===forward).length,links.length)
  for(const e of links){
    assert.ok(targets(network,e.source,forward).includes(e.target))
    assert.ok(targets(network,e.target,reverse).includes(e.source))
  }
}
for(const row of Object.values(model.psu.rows)){
  assert.equal(targets(network,row.id,'hasPart').length,8)
  assert.equal(targets(network,row.id,'panelFitting').length,2)
  assert.equal(targets(network,row.id,'serves').length,3)
  assert.deepEqual(targets(network,row.id,'localPlenum'),[row.box])
  assert.deepEqual(targets(network,row.id,'lightingUnit'),[row.light])
}
assert.equal(new Set([...entries.keys()].map(id=>network.resolve(id,entries.get(id).namespace==='layer'?'module':'occurrence').key)).size,897)

import {designFor} from '../src/ontology/design.mjs'
import {observations} from '../src/ontology/work.mjs'
import {createFeed} from '../src/feed.mjs'
import {compareBuilds,alternative} from '../src/configuration.mjs'
import {evaluate} from '../src/work.mjs'
const design=designFor(model,plan.configuration,graph,plan)
const alternate=compareBuilds(model,plan,read('status/alternate'))
const revised=designFor(model,alternative.configuration)
assert.equal(designFor(model),design)
assert.equal(entitiesOf(design,'section').length,1144)
assert.equal(entitiesOf(design,'fixture').length,94)
assert.equal(entitiesOf(design,'route').filter(n=>n.title==='assembled').length,629)
assert.equal(entitiesOf(design,'route').filter(n=>n.properties.boundary).length,80)
assert.equal(design.segments().length,9236)
const shared=design.segments().filter(s=>s.links.length>1)
assert.equal(shared.length,1749)
assert.equal(new Set(shared.flatMap(s=>s.links.map(l=>l.id))).size,277)
assert.equal(entitiesOf(design,'task').length,540)
assert.equal(entitiesOf(design,'material').length,78)
assert.equal(entitiesOf(revised,'task').length,541)
assert.equal([...design.assertions()].filter(a=>a.term==='precedes').length,509)
assert.equal([...revised.assertions()].filter(a=>a.term==='precedes').length,510)
assert.equal(design.conflicts().length,0)
for(const [id,scope] of plan.scope){
  for(const owner of design.resolve(id).matches.filter(k=>['occurrence','connection'].includes(design.entity(k).type))){
    assert.deepEqual(new Set(design.neighbors(owner,'showsWork').map(n=>design.entity(n.target).id)),scope,id)
  }
}
for(const [id,fixture] of Object.entries(model.manufacturing.hardware)){
  assert.deepEqual(targets(design,id,'fixtureFor','fixture'),[fixture.owner])
}
const feed=createFeed(plan,()=>Date.parse('2026-12-30T12:10:00Z'))
const sample=read('status/snapshot')
feed.apply(sample)
const first=observations(design,plan,feed)
assert.equal(first.state('join:W-LT-07L').state,'Blocked')
assert.equal(entitiesOf(first.index,'observation').length,597)
const receipt=read('status/receipt')
feed.apply(receipt,true)
assert.equal(feed.apply(receipt,true),false)
const later=observations(design,plan,feed)
assert.equal(later.state('join:W-LT-07L').state,'Ready')
assert.equal(later.state('inspect:W-LT-07L').state,'Blocked')
assert.equal(observations(design,plan,feed,1).state('join:W-LT-07L').state,'Blocked')
assert.equal(entitiesOf(later.index,'observation').length,598)
assert.equal(observations(revised,alternate.plan,alternate.feed).aircraft,'RA-52-002')
assert.throws(()=>observations(revised,plan,feed),/Unknown build/)
for(const [id,result] of evaluate(plan,feed.records,feed.asOf))assert.equal(later.state(id).state,result.state)
console.log('Routes, work, configuration and report history passed')

import {inspect,trace,sharedSources,impact,compareDesigns,descendants,explain,releaseStorage} from '../src/ontology/queries.mjs'
const ids=items=>items.map(n=>n.id)
const upstream=(id,medium)=>ids(trace(design,id,medium).matches)
assert.deepEqual(upstream('IFE-7A','power'),['SEB-7L','ZONE-FL','PDU','BUS'])
assert.deepEqual(upstream('IFE-7A','data'),['SEB-7L','ZONE-FL','SW','MEDIA'])
assert.deepEqual(upstream('VENT-7A','supply'),['BOX-7L','T-7L','SUP-L','MIX','PACK'])
assert.equal(trace(design,'USB-7A','data').status,'explicitly absent')
assert.equal(trace(design,'FAN','power').status,'unknown')
assert.equal(trace(design,'IFE-7A','power','upstream',{depth:2}).truncated,true)
assert.deepEqual(ids(sharedSources(design,'IFE-7A','IFE-7B','data').nearest),['SEB-7L'])
assert.deepEqual(ids(sharedSources(design,'IFE-7A','IFE-8A','data').nearest),['SW'])
assert.deepEqual(ids(sharedSources(design,'IFE-7A','IFE-8A','power').nearest),['PDU'])
assert.deepEqual(ids(impact(design,'data/SEB-7L/IFE-7A','data').direct),['IFE-7A'])
assert.equal(impact(design,'data/SEB-7L/IFE-7A','data').requirements.length,1)
assert.equal(inspect(design,'IFE-7A',{build:first}).work.length,5)
assert.equal(inspect(design,'USB-7A',{build:first}).work.length,3)
assert.equal(inspect(design,'mainDeck_row7L').gaps.length,0)
assert.equal(inspect(design,'W-LT-07L').status,'ambiguous')
assert.equal(inspect(design,'W-LT-07L',{type:'occurrence',build:first}).work.length,10)
assert.equal(descendants(design,'mainDeck_row2L').matches.filter(n=>n.title==='foot').length,4)
assert.deepEqual(targets(design,'W-LT-07L','hasFixture').sort(),['CL-W-LT-07L','CV-W-LT-07L'])
assert.equal(design.entity(design.ref('occurrence','W-LT-07L')).properties.displayLengthM,5.97)
assert.deepEqual(targets(design,'join:W-LT-07L','requiresPriorTask','task').sort(),['mount:J-FL','mount:LT-07L','retain:W-LT-07L'])
assert.equal(compareDesigns(design,revised).filter(x=>x.type==='connection').length,2)
for(const [start,medium,prefix,count] of [
  ['SW','data','IFE-',52],['SW','data','AP-',2],['MIX','supply','VENT-',52],['MIX','supply','DIF-',26],
  ['J-FL','power','LT-',7],['J-AR','power','READ-',12],['RELEASE','release','DOOR-',26]
])assert.equal(trace(design,start,medium,'downstream').matches.filter(x=>x.id.startsWith(prefix)).length,count)
for(const row of Object.values(model.psu.rows))for(const seat of row.seats){
  assert.deepEqual(upstream(seat.mask,'oxygen'),[row.source])
  assert.deepEqual(ids(trace(design,seat.call,'call','downstream').matches),['CALL-CTRL','ATT'])
  assert.equal(upstream(seat.vent,'supply').at(-1),'PACK')
  assert.equal(upstream('IFE-'+seat.seat,'power').at(-1),'BUS')
  assert.equal(upstream('IFE-'+seat.seat,'data').at(-1),'MEDIA')
}
for(const a of design.assertions())assert.ok(explain(design,a.id).length)
console.log('Inspection, trace, shared supply, impact and proof checks passed')

const expectedSources={
  nodes:122,definitions:9,edges:222,'systems/devices':170,'air/units':192,'psu/parts':211,
  'psu/rows':26,'interior/modules':208,'manufacturing/hardware':94,'systems/links':254,
  'air/ducts':191,'psu/links':237,'manufacturing/tasks':250,'manufacturing/precedence':249,'manufacturing/plans':63,
  tasks:290,prerequisites:260,scope:1003
}
const audit=[...design.coverage()]
for(const [path,count] of Object.entries(expectedSources)){
  const rows=audit.filter(r=>r.locator.startsWith(path+'/'))
  assert.equal(rows.length,count,path)
  for(const row of rows)for(const id of row.targets)assert.ok(design.entity(id)||design.assertion(id),row.locator)
  if(process.argv.includes('--audit'))console.log(path,rows.length,rows.filter(r=>r.disposition==='alias').length,
    rows.filter(r=>r.disposition==='partial').length,rows.reduce((total,r)=>total+r.multiplicity,0))
}
assert.equal(audit.length,Object.values(expectedSources).reduce((a,b)=>a+b,0))
assert.equal([...entries.keys()].filter(id=>!plan.scope.has(id)).length,336)
assert.equal(graph.edges.filter(e=>!plan.scope.has(e.id)).length,209)
assert.equal([...plan.materials.values()].filter(id=>!first.current(id)).length,3)
assert.equal(entitiesOf(first.index,'installed').length,5)
assert.equal(first.state('close:W-LT-06L').finding.status,'corrected')
assert.equal(first.state('close:W-LT-05L').finding.status,'passed')
assert.equal(first.state('mount:mainDeck_row7L').gates.length,2)
assert.deepEqual(ids(trace(design,'GR-7L','return','downstream').matches).slice(0,4),['R-7L','R-8L','RET-L','COL'])
assert.deepEqual(ids(trace(design,'CALL-7A','call','downstream').matches),['CALL-CTRL','ATT'])
assert.equal(trace(design,'CALL-7A','call','downstream').boundaries.length,2)
assert.equal(design.resolve('W-LT-07L','connection').key,design.ref('connection','W-LT-07L'))
assert.equal(design.entity(design.ref('occurrence','PDU')).properties.device.kind,'Distribution')
assert.equal(design.entity(design.ref('occurrence','IFE-7A')).properties.title,'Screen 7A')
assert.equal(revised.entity(revised.ref('occurrence','IFE-7A')).properties.title,'Screen 7A · Revision B')
assert.ok(Object.isFrozen(design.entity(design.ref('occurrence','PDU')).properties.device))
const reverseMaps=structuredClone(model)
for(const group of [reverseMaps,reverseMaps.systems,reverseMaps.air,reverseMaps.psu,reverseMaps.interior,reverseMaps.manufacturing]){
  for(const [name,value] of Object.entries(group)){
    if(value&&typeof value==='object'&&!Array.isArray(value))group[name]=Object.fromEntries(Object.entries(value).reverse())
  }
}
const reordered=designFor(reverseMaps)
assert.equal(reordered.fingerprint,design.fingerprint)
assert.deepEqual(ids(trace(reordered,'IFE-7A','power').matches),upstream('IFE-7A','power'))
assert.deepEqual([...reordered.assertions()].map(a=>a.id).sort(),[...design.assertions()].map(a=>a.id).sort())
const invalid=structuredClone(model)
invalid.psu.rows['PSU-7L'].seats[0].seat='7D'
assert.throws(()=>cabin(createIndex('A'),invalid),/Wrong seat/)
const cyclic=createIndex('A')
const a=cyclic.add('occurrence','a','a',{},proof)
const b=cyclic.add('occurrence','b','b',{},proof)
cyclic.link(a,'partOf',b,proof)
assert.throws(()=>cyclic.link(b,'partOf',a,proof),/cycle/)
assert.throws(()=>cyclic.link(a,'mountedOn',b,evidence('test','/visual','depiction'),{interface:'foot'}),/Unverified/)
assert.throws(()=>cyclic.link(a,'partOf','missing',proof),/Invalid/)
console.log('Source reconciliation, geometry limits and deterministic identity passed',design.count,design.relationCount)

assert.equal(releaseStorage(design).paths.length,52)
assert.equal(trace(design,'BUS','power').status,'outside modeled boundary')
assert.equal(trace(design,'IFE-7A','data').requirements.length,1)
assert.equal(inspect(design,'join:W-LT-07L',{build:later}).workState.state,'Ready')
assert.equal(inspect(design,'kit:W-LT-07L',{build:later}).current.length,1)
assert.equal(inspect(design,'kit:W-LT-07L',{build:later}).current[0].properties.status,'received')
assert.equal(inspect(design,'IFE-7A',{build:first}).current[0].properties.serial,'RA52-IFE-7A-02')
assert.equal(inspect(design,'IFE-7A',{build:first}).work.length,5)
assert.equal(inspect(design,'IFE-7A',{build:first,terms:['hostedByPair']}).matches.length,1)
assert.equal(inspect(design,'IFE-7A',{build:first,terms:['hostedByPair']}).work.length,5)

for(const [id,entry] of entries){
  const result=inspect(design,id,{type:entry.namespace==='layer'?'module':'occurrence'})
  assert.equal(result.status,'known',id)
  assert.equal(result.subject.id,id)
  assert.ok(result.subject.evidence.locator,id)
}
for(const [id,item] of Object.entries(model.systems.devices)){
  if(item.existing)assert.deepEqual(design.entity(design.ref('occurrence',id)).properties.device,item)
}
for(const [id,group] of Object.entries(model.interior.modules)){
  for(const module of Object.values(group)){
    assert.deepEqual(targets(design,module.id,'partOf','module'),[id])
    assert.deepEqual(targets(design,module.id,'associatedWith','module').filter(id=>graph.nodes[id]).sort(),[...module.devices].sort())
  }
}
for(const subject of ['IFE-7A','IFE-7B','IFE-8A','IFE-13D']){
  const result=trace(design,subject,'data')
  assert.ok(result.paths.every(p=>p.every(step=>step.transfer.properties.medium==='data')))
  assert.ok(result.requirements.every(r=>r.qualifiers.medium==='data'))
}
for(const [id,record] of Object.entries(model.nodes)){
  if(record.kind!=='Seats')continue
  const row=Number(id.slice(12,-1))
  assert.equal(targets(design,id,'railBelow').length,row<=3?2:0)
  assert.equal(targets(design,id,'mountedOn').length,0)
}
for(const [state,count] of Object.entries({Accepted:371,Ready:64,Blocked:77,Active:1,Unknown:27})){
  assert.equal([...plan.applicable].filter(id=>first.state(id).state===state).length,count)
}
const reportB=observations(revised,alternate.plan,alternate.feed)
assert.equal(entitiesOf(reportB.index,'observation').length,8)
assert.equal(reportB.state('shield:data/ZONE-FL/SEB-7L').state,'Ready')
assert.equal(reportB.state('check:data/ZONE-FL/SEB-7L').state,'Blocked')
assert.equal(first.state('shield:data/ZONE-FL/SEB-7L'),undefined)
assert.deepEqual(targets(revised,'check:data/ZONE-FL/SEB-7L','requiresPriorTask','task'),['shield:data/ZONE-FL/SEB-7L'])
assert.deepEqual(targets(design,'check:data/ZONE-FL/SEB-7L','requiresPriorTask','task'),['connect:data/ZONE-FL/SEB-7L'])
const missingReport=first.state('join:W-LT-13R')
assert.equal(missingReport.gates.find(g=>g.id==='kit:W-LT-13R').met,null)
assert.equal(first.current('kit:W-LT-13R'),undefined)
console.log('All 897 catalog inspections and configuration-specific acceptance cases passed')

// A receipt belongs to its own revision. A rejected update must not become current.
let now=Date.parse('2026-12-30T12:16:00Z')
const live=createFeed(plan,()=>now)
live.apply(sample)
live.apply(receipt,true)
const atReceipt=now
now+=60000
const third={...receipt,id:'third',revision:3,base:2}
live.apply(third,true)
assert.equal(live.apply(third,true),false)
assert.deepEqual(live.history.map(h=>h.receipt),[null,atReceipt,now])
assert.throws(()=>live.apply({...third,id:'gap',base:4,revision:5},true),/gap/)
assert.equal(observations(design,plan,live).state('join:W-LT-07L').gap,true)
assert.equal(observations(design,plan,live,2).historical,true)
live.apply({...sample,id:'restore',observed:receipt.observed,recorded:receipt.recorded,revision:6,
  records:sample.records.map(r=>r.id===receipt.records[0].id?receipt.records[0]:r)},true)
assert.equal(observations(design,plan,live).gap,false)
now+=3600000
assert.equal(observations(design,plan,live,2).state('join:W-LT-07L').stale,false)
assert.equal(observations(design,plan,live).state('join:W-LT-07L').stale,true)
assert.throws(()=>designFor(model,'RA-52-B',graph),/graph configuration/)
assert.throws(()=>designFor(model,'RA-52-A',undefined,alternate.plan),/work configuration/)
assert.throws(()=>verifyProof('bad',()=>({evidence:[evidence('x','y','derived')],premises:[]})),/Ungrounded/)
const unplugged=structuredClone(model)
unplugged.systems.links=unplugged.systems.links.filter(e=>e.target!=='IFE-7A'||e.medium!=='data')
const isolated=designFor(unplugged)
assert.equal(targets(isolated,'IFE-7A/local-content-display','requiresService','function').length,2)
assert.match(inspect(isolated,'IFE-7A').gaps.join(),/data/)
assert.equal(trace(isolated,'IFE-7A','data').requirements.length,1)
for(const db of [design,revised]){
  assert.equal(entitiesOf(db,'requirement').length,160)
  for(const slot of entitiesOf(db,'requirement'))assert.equal(db.neighbors(slot.key,'boundTo').length,1)
  const seats=entitiesOf(db,'occurrence').filter(n=>n.properties.kind==='Seats')
  assert.equal(seats.length,26)
  for(const seat of seats)assert.equal(inspect(db,seat.key).attachment.unmapped.length,0)
}
console.log('Feed integrity, service requirements and physical attachment gaps passed')
