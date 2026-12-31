import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {exercise} from '../src/exercise.mjs'
const model=JSON.parse(readFileSync(new URL('../data/aircraft.json',import.meta.url)))
const lights=Object.values(model.nodes).filter(n=>n.kind==='Lights')
assert.equal(lights.length,26)
for(const {id} of lights){
 const sim=exercise(model,id)
 assert.equal(sim.order.length,10)
 assert.equal(sim.attempt(sim.close),false)
 assert.equal(sim.attempt('join:'+sim.wire),false)
 assert.equal(sim.done.size,0)
 sim.preview()
 assert.equal(sim.closed,true)
 assert.equal(sim.attempt(sim.next()),false)
 sim.reopen()
 for(const k of ['access:'+sim.wire,'route:'+sim.wire,'retain:'+sim.wire])assert(sim.attempt(k))
 assert.equal(sim.missing('join:'+sim.wire).length,2)
 while(sim.next())assert(sim.attempt(sim.next()))
 assert(sim.closed)
 assert.equal(sim.done.size,10)
 assert.equal(sim.undo(),sim.close)
 assert(!sim.closed)
 sim.reset()
 for(const k of sim.order)assert(sim.attempt(k))
 assert.equal(sim.done.size,10)
}
console.log('All 26 light exercises passed in two valid orders.')

import {cabinState} from '../src/cabin.mjs'
const memory=new Map()
const store={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}
const cabin=cabinState(model,store)
for(const [source,lamps] of cabin.branches){
 const first=lamps[0],second=lamps[1]
 const a=exercise(model,first.id,cabin)
 for(const id of a.order.filter(id=>!id.endsWith(':'+source)))a.attempt(id)
 assert.equal(cabin.describe(first).waiting.length,1)
 const b=exercise(model,second.id,cabin)
 assert(b.attempt('site:'+source))
 assert(b.attempt('mount:'+source))
 assert.deepEqual(cabin.branch(source).readyLights.map(l=>l.id),[first.id])
 assert.equal(cabin.describe(second).canConnect,false)
 const c=exercise(model,first.id,cabin)
 assert.equal(c.done.size,7)
 assert(c.attempt('join:'+first.wire))
 assert.equal(b.canUndo,false)
 assert.equal(b.undo(),undefined)
 b.reset()
 assert(cabin.done.has('mount:'+source))
 assert(cabinState(model,store).done.has('join:'+first.wire))
}
cabin.clear()
for(const light of lights){
 const sim=exercise(model,light.id,cabin)
 while(sim.next())assert(sim.attempt(sim.next()))
}
assert.equal(cabin.done.size,26*8+4*2)
assert.equal(cabinState(model,store).done.size,216)
console.log('All four branches passed, with 216 unique completed tasks across 26 lights.')
