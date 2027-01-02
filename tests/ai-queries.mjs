import assert from 'node:assert/strict'
import {query,validate} from '../server/queries.mjs'
import {examples} from '../src/aiContext.mjs'
import {workPlan,evaluate} from '../src/work.mjs'
import {systemGraph} from '../src/systemGraph.mjs'
import {identities} from '../src/identity.mjs'
import {createFeed} from '../src/feed.mjs'
import {compareBuilds} from '../src/configuration.mjs'
import {readFileSync} from 'node:fs'

const read = file=>JSON.parse(readFileSync(new URL('../data/'+file+'.json',import.meta.url)))
const model = read('aircraft')
const plan = workPlan(model,identities(model,systemGraph(model)))
const feed = createFeed(plan)
function sample({plan,feed}) {
  return {...feed.report,plan,records:feed.records,source:feed.report.id,results:evaluate(plan,feed.records,feed.report.observed)}
}
feed.apply(read('status/snapshot'))
const first = sample({plan,feed})
feed.apply(read('status/receipt'))
const second = sample({plan,feed})
const alternate = sample(compareBuilds(model,plan,read('status/alternate')))
const run = (tool,report=first)=>{
  const example = examples.find(item=>item.tool===tool)
  const request = validate({name:tool,arguments:JSON.stringify(example.args||{})})
  assert.ok(request)
  return query(model,report,request,example)
}
for (const {tool} of examples) {
  const result = run(tool)
  assert.ok(result.evidence.length && result.evidence.length<=12)
  assert.ok(result.ids.length<=12)
  assert.ok(result.scope.includes('RA-52-001'))
}
assert.equal(run('seat_count').facts.seats,52)
assert.equal(run('task_counts').facts.counts.Blocked,77)
assert.deepEqual(run('blocked_areas').facts.counts[0],{area:'Aft left',count:49})
assert.equal(run('resolve_name').outcome,'ambiguous')
assert.match(run('inspect_part').answer,/RA52-IFE-7A-02/)
assert.equal(run('inspect_part').outcome,'partial')
const power = run('trace_service')
assert.match(power.answer,/IFE-7A → SEB-7L → ZONE-FL → PDU → BUS/)
const data = query(model,first,{tool:'trace_service',args:{medium:'data'}},{previous:power.ids[0]})
assert.match(data.answer,/IFE-7A → SEB-7L/)
assert.doesNotMatch(data.answer,/PDU/)
const context = {selection:{type:'occurrence',id:'IFE-7B'},previous:power.ids[0]}
assert.equal(query(model,first,{tool:'trace_service',args:{medium:'power'}},context).outcome,'ambiguous')
assert.equal(query(model,first,{tool:'trace_service',args:{medium:'power',subject:'Screen 7A'}},
  {...context,question:'What powers Screen 7A?'}).ids[0].id,'IFE-7A')
assert.equal(query(model,first,{tool:'inspect_part',args:{}},{selection:context.selection}).ids[0].id,'IFE-7B')
assert.equal(query(model,first,{tool:'inspect_part',args:{}},{}).outcome,'unknown')
assert.equal(run('shared_sources').facts.nearest[0].id,'SEB-7L')
assert.equal(run('receive_material').facts.total,1)
assert.equal(first.records.get('kit:W-LT-07L').status,'missing')
assert.equal(run('explain_task').facts.state,'Blocked')
assert.equal(run('explain_task',second).facts.state,'Ready')
assert.equal(run('receive_material',second).outcome,'empty')
assert.equal(run('task_counts',second).facts.counts.Blocked,76)
assert.equal(run('task_counts',alternate).facts.total,541)
assert.equal(run('receive_material',alternate).outcome,'unknown')
assert.equal(run('task_counts',null).outcome,'unknown')
assert.equal(run('seat_count',null).facts.seats,52)
assert.equal(validate({name:'trace_service',arguments:{medium:'scripts'}}),null)
assert.equal(validate({name:'task_counts',arguments:{extra:'ignored'}}),null)
assert.equal(validate({name:'update',arguments:{}}),null)
assert.equal(query(model,first,{tool:'inspect_part',args:{subject:'7A'}},{question:'Inspect 17A'}).outcome,'unknown')
console.log('AI queries passed · offline sample reports, evidence, scenarios and input checks')
