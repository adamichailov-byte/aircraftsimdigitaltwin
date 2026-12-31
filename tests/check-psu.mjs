import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const model=JSON.parse(readFileSync(new URL('../data/aircraft.json',import.meta.url)))
const {rows,parts,links}=model.psu
const {units}=model.air
const {devices,links:systemLinks}=model.systems
const allLinks=[...systemLinks,...links]
const supply=model.air.ducts.filter(e=>e.circuit==='supply')

assert.equal(Object.keys(rows).length,26)
assert.equal(Object.keys(parts).length,211)
assert.equal(links.length,237)
assert.deepEqual([...new Set(links.map(e=>e.medium))].sort(),['call','houses','oxygen','power','release'])

const known=new Set([...Object.keys(parts),...Object.keys(devices),...Object.keys(units)])
for(const e of links){
  assert(known.has(e.source)&&known.has(e.target),'Unknown PSU endpoint: '+e.source+' -> '+e.target)
}

function path(key,medium,{downstream=false}={}){
  const edges=medium==='air'?supply:allLinks.filter(e=>e.medium===medium),ids=[key]
  for(let e;(e=edges.find(e=>e.target===ids[0]));)ids.unshift(e.source)
  if(downstream)for(let e;(e=edges.find(e=>e.source===ids.at(-1)));)ids.push(e.target)
  return ids
}

const seats=[],seatIds=new Set()
for(const r of Object.values(rows)){
  const label=r.id.slice(4),side=label.slice(-1)
  assert.equal(r.title,'Passenger service unit '+label)
  assert.equal(model.nodes[r.host].kind,'Seats')
  assert.equal(r.seats.length,2)
  assert.equal(r.lid,'DOOR-'+label)
  assert.equal(r.source,'O2-'+label)
  assert.equal(r.box,'BOX-'+label)
  assert.equal(parts[r.lid].kind,'Mask compartment')
  assert.equal(parts[r.source].kind,'Emergency oxygen')
  assert.deepEqual(path(r.lid,'release'),['RELEASE',r.lid])
  for(const s of r.seats){
    assert.equal(s.vent,'VENT-'+s.seat)
    assert.equal(s.lamp,'READ-'+s.seat)
    assert.equal(s.call,'CALL-'+s.seat)
    assert.equal(s.mask,'MASK-'+s.seat)
    assert.equal(units[s.vent].pair,r.host)
    assert.equal(parts[s.lamp].kind,'Reading lights')
    assert.equal(parts[s.call].kind,'Crew communication')
    assert.equal(parts[s.mask].kind,'Emergency oxygen')
    for(const key of [s.vent,s.lamp,s.call,s.mask]){
      assert(!seatIds.has(key),'Duplicate seat fitting: '+key)
      seatIds.add(key)
    }
    const ventPath=path(s.vent,'air')
    assert.equal(ventPath[0],'PACK')
    assert(ventPath.includes('MIX'))
    assert(ventPath.includes('SUP-'+side))
    assert(ventPath.includes('T-'+label))
    assert.equal(ventPath.at(-2),r.box)
    assert.equal(ventPath.at(-1),s.vent)

    const lampPath=path(s.lamp,'power')
    assert.equal(lampPath.length,5)
    assert.deepEqual(lampPath.slice(0,2),['BUS','PDU'])
    assert.match(lampPath[2],/^J-/)
    assert.equal(lampPath[3],r.light)
    assert.equal(lampPath[4],s.lamp)

    assert.deepEqual(path(s.call,'call',{downstream:true}),[s.call,'CALL-CTRL','ATT'])
    assert.deepEqual(path(s.mask,'oxygen'),[r.source,s.mask])
    assert.equal(links.filter(e=>e.medium==='houses'&&e.source===r.lid&&e.target===s.mask).length,1)
    seats.push(s.seat)
  }
  assert.deepEqual(r.seats.map(s=>s.seat),[0,1].map(i=>label.slice(0,-1)+(side==='L'?'AB':'CD')[i]))
}

assert.equal(seats.length,52)
assert.equal(new Set(seats).size,52)
assert.equal(seatIds.size,208)
for(const key of ['ATT','CALL-CTRL']){
  assert.equal(parts[key].kind,'Crew communication')
  assert.deepEqual(path(key,'power'),['BUS','PDU',key])
}
assert.equal(parts.RELEASE.kind,'Mask compartment')
const touched=new Set(links.flatMap(e=>[e.source,e.target]))
assert.deepEqual(Object.keys(parts).filter(k=>!touched.has(k)),[])

console.log('All 26 PSUs passed: 52 seats with air, reading-light, call, oxygen and release paths (211 parts, 237 links).')
