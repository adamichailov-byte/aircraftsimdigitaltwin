import {createIndex,evidence,source,sorted,freeze} from './index.mjs'
import {occurrence} from './cabin.mjs'
import {evaluate} from '../work.mjs'
import {createFeed,staleAfter} from '../feed.mjs'
import {build} from '../identity.mjs'
import {alternative} from '../configuration.mjs'

const imported=locator=>evidence('src/work.mjs',locator,'imported',{rule:'workPlan v1'})
export function work(db,model,plan){
  const original=model.manufacturing
  const task=id=>db.ref('task',id)
  for(const [id,operation] of sorted(Object.fromEntries(plan.tasks))){
    const proof=original.tasks[id]?source('manufacturing/tasks/'+id):imported('tasks/'+id)
    const subject=db.add('task',id,operation.title,operation,proof)
    db.record(proof.locator.replace(/^\//,''),[subject])
    for(const [ordinal,part] of operation.parts.entries()){
      db.link(subject,'actsOn',occurrence(db,part),proof,{ordinal})
    }
    for(const fixture of operation.hardware||[])db.link(subject,'usesFixture',db.ref('fixture',fixture),proof)
    const location=plan.locations.get(id)
    if(!location)throw Error('Missing work location '+id)
    const areaId=JSON.stringify([location.row,location.side,location.zone,location.system,location.subject])
    const area=db.ref('area',areaId)
    if(!db.entity(area))db.add('area',areaId,location.system,location,imported('locations/'+id))
    db.link(subject,'assignedWorkArea',area,imported('locations/'+id))
  }
  for(const [owner,ids] of sorted(original.plans)){
    const proof=source('manufacturing/plans/'+owner)
    const targets=ids.map((id,ordinal)=>db.link(task(id),'indexedUnder',occurrence(db,owner),proof,{ordinal}))
    db.record(proof.locator.replace(/^\//,''),targets)
  }
  const origins=new Map(original.precedence.map((row,i)=>[JSON.stringify(row),i]))
  for(const [id,edges] of plan.prerequisites){
    for(const edge of edges){
      const i=origins.get(JSON.stringify(edge))
      const proof=i===undefined?imported('prerequisites/'+id+'/'+edge.before):source('manufacturing/precedence/'+i)
      const relation=db.link(task(edge.before),'precedes',task(id),proof,{basis:edge.basis,why:edge.why})
      db.record(proof.locator.replace(/^\//,''),[relation])
    }
  }
  for(const [id,material] of plan.materials){
    const proof=imported('materials/'+id)
    const target=db.add('material',material,material,{task:id},proof)
    db.link(task(id),'requiresMaterial',target,proof)
  }
  for(const [id,ids] of plan.scope){
    const owners=['occurrence','connection'].map(type=>db.ref(type,id)).filter(k=>db.entity(k))
    if(!owners.length)throw Error('Unresolved scope '+id)
    const proof=imported('scope/'+id)
    for(const owner of owners)for(const operation of ids)db.link(task(operation),'includedInScope',owner,proof)
    db.record('scope/'+id,owners,owners.length>1?'alias':'resolved',owners.length>1?'Cable and transfer share one legacy scope':'')
  }
  for(const [id,pack] of plan.packages){
    const proof=imported('packages/'+id)
    const target=db.add('package',id,'Work package '+id,pack,proof)
    for(const operation of pack.ids)db.link(task(operation),'inPackage',target,proof)
  }
}
function subjectFor(db,plan,id,proof){
  if(plan.tasks.has(id))return db.ref('task',id)
  if(id.startsWith('finding:')){
    const target=db.ref('finding',id)
    if(!db.entity(target)){
      db.add('finding',id,'Inspection finding',{task:id.slice(8)},proof)
      db.link(target,'findingOn',db.ref('task',id.slice(8)),proof)
    }
    return target
  }
  if(id.startsWith('revision:')){
    const name=id.slice(9)
    const part=db.ref('occurrence',name)
    return db.entity(part)?part:db.ref('connection',name)
  }
  return db.ref('material',id)
}
export function observations(design,plan,feed,revision){
  const historical=revision!==undefined
  revision??=feed.report.revision
  const gap=!historical&&feed.gap
  const history=feed.history.filter(e=>e.report.revision<=revision)
  const selected=history.at(-1)
  if(!selected||selected.report.revision!==revision||selected.report.configuration!==design.design)
    throw Error('Unknown build or report revision')
  const db=createIndex(design.design,design)
  const {aircraft,configuration}=selected.report
  const expected=configuration===alternative.configuration?alternative:build
  if(aircraft!==expected.aircraft||plan.configuration!==configuration)throw Error('Wrong build or work configuration')
  const facts=new Map(),current=new Map()
  for(const {report,receipt} of history){
    if(report.kind==='snapshot'){
      facts.clear()
      current.clear()
    }
    const {records,...envelope}=report
    for(const [i,row] of records.entries()){
      const proof=evidence('report:'+report.id,'/records/'+i,'reported',{aircraft,configuration,
        source:report.source,revision:report.revision,observed:row.observed,receipt})
      const slots=[aircraft,report.source,report.id,row.id]
      const observation=db.add('observation',row.id,row.id,{...row,envelope,receipt},proof,slots)
      const subject=subjectFor(db,plan,row.id,proof)
      db.link(observation,'reportsOn',subject,proof)
      db.record(report.id+'/'+i,[observation,subject])
      current.set(row.id,observation)
      facts.set(row.id,row)
      if(row.serial){
        const serial=id=>{
          const key=JSON.stringify([configuration,'installed',aircraft,id])
          if(!db.entity(key))db.add('installed',id,id,{aircraft},proof,[aircraft,id])
          return key
        }
        const item=serial(row.serial)
        db.link(item,'installedAt',subject,proof,{observation})
        if(row.previous)db.link(item,'supersedes',serial(row.previous),proof,{observation})
      }
    }
  }
  const asOf=historical?selected.report.observed:feed.asOf
  const states=evaluate(plan,facts,asOf)
  const index=db.finish()
  return Object.freeze({index,aircraft,configuration,revision,asOf,historical,gap,
    current:id=>current.get(id),state:id=>{
      const result=states.get(id)
      if(!result)return undefined
      return freeze({...result,historical,gap,observation:current.get(id),stale:result.fact?Date.parse(asOf)-Date.parse(result.fact.observed)>staleAfter:null,
        gates:result.gates.map(g=>({...g,observation:current.get(g.id)}))})
    }})
}
export function replay(design,plan,reports,identity,clock){
  const feed=createFeed(plan,clock,identity)
  for(const report of reports)feed.apply(report)
  return observations(design,plan,feed)
}
