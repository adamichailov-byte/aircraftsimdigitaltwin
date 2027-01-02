import {build} from './identity.mjs'
import {indexById} from './identity.mjs'

export const channelName='atlas.ra52.reports.v1'
export const staleAfter=15*60*1000
const utc=t=>typeof t==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(t) &&
  Number.isFinite(Date.parse(t)) && new Date(t).toISOString()===t.replace(/(?<!\.\d{3})Z$/,'.000Z')
const requireValid=(condition,message)=>{if(!condition)throw Error(message)}
const text=v=>typeof v==='string'&&v.length>0&&v.length<=160

export function createFeed(plan,clock=Date.now,identity=build){
  const seen=new Map()
  const history=[]
  const materials=new Set(plan.materials.values())
  let snapshot,records=new Map(),gap=false,receipt=null
  function validate(record,report){
    const {id,status,observed}=record
    requireValid(text(id)&&utc(observed)&&Date.parse(observed)<=Date.parse(report.observed),'Invalid observation')
    if(plan.applicable.has(id)){
      requireValid(['pending','accepted','active'].includes(status),'Invalid task status')
      for(const field of ['plannedHours','bookedHours']){
        if(field in record)requireValid(Number.isFinite(record[field])&&record[field]>=0,'Invalid labor hours')
      }
      requireValid(!('due' in record)||utc(record.due),'Invalid due date')
      requireValid(status==='accepted'?utc(record.finished)&&Date.parse(record.finished)<=Date.parse(observed):!('finished' in record),'Invalid finish')
    }else if(id.startsWith('revision:')&&plan.scope.has(id.slice(9))){
      requireValid(text(record.required)&&text(record.installed)&&text(record.serial)&&
        ['installed','replaced','repaired'].includes(status),'Invalid installation revision')
      if(status==='replaced')requireValid(text(record.previous)&&record.previous!==record.serial,'Invalid replacement')
    }else if(materials.has(id)){
      requireValid(['missing','received'].includes(status)&&utc(record.promised)&&text(record.label),'Invalid material')
    }else if(id.startsWith('finding:')&&plan.applicable.has(id.slice(8))&&id.startsWith('finding:close:')){
      requireValid(['open','corrected','passed'].includes(status)&&text(record.detail)&&text(record.action)&&
        Number.isFinite(record.hours)&&record.hours>=0&&Number.isSafeInteger(record.cycles)&&record.cycles>=0,'Invalid finding')
    }else throw Error('Unknown subject '+id)
  }
  function apply(report,local=false){
    requireValid(report?.version===1&&report.aircraft===identity.aircraft&&report.configuration===identity.configuration,'Wrong build or schema')
    requireValid(text(report.source)&&text(report.id)&&Number.isSafeInteger(report.revision)&&report.revision>0,'Invalid report identity')
    requireValid(utc(report.observed)&&utc(report.recorded)&&Date.parse(report.recorded)>=Date.parse(report.observed),'Invalid report time')
    requireValid(Array.isArray(report.records)&&report.records.length>0,'Empty report')
    const signature=JSON.stringify(report)
    if(seen.has(report.id)){
      requireValid(seen.get(report.id)===signature,'Conflicting report ID')
      return false
    }
    const full=report.kind==='snapshot'
    requireValid(full||report.kind==='update','Invalid report type')
    requireValid(!snapshot||snapshot.source===report.source,'Different source')
    requireValid(!snapshot||report.revision>snapshot.revision&&Date.parse(report.observed)>=Date.parse(snapshot.observed),'Older report')
    requireValid(full||snapshot&&!gap,'Snapshot required')
    if(full)requireValid(report.coverage==='cabin','Invalid coverage')
    const batch=indexById(report.records)
    const next=full?new Map():new Map(records)
    for(const record of batch.values()){
      validate(record,report)
      const old=records.get(record.id)
      requireValid(!old||Date.parse(old.observed)<=Date.parse(record.observed),'Older observation')
      if(old?.due)requireValid(old.due===record.due,'Baseline due date changed')
      if(old?.finished)requireValid(record.finished===old.finished,'Completed task changed')
      next.set(record.id,structuredClone(record))
    }
    if(!full&&(report.base!==snapshot.revision||report.revision!==snapshot.revision+1)){
      gap=true
      throw Error('Revision gap · fresh snapshot required')
    }
    for(const row of next.values()){
      if(row.id.startsWith('finding:')&&row.status!=='passed'){
        requireValid(next.get(row.id.slice(8))?.status!=='accepted','Closure under hold')
      }
    }
    records=next
    snapshot=structuredClone(report)
    receipt=local?clock():null
    history.push({report:structuredClone(snapshot),receipt})
    seen.set(report.id,signature)
    gap=false
    return true
  }
  return {apply,get history(){return structuredClone(history)},get records(){return records},get report(){return snapshot},get receipt(){return receipt},get gap(){return gap},
    get asOf(){return receipt===null?snapshot.observed:new Date(clock()).toISOString()},
    stale(row=snapshot){return clock()-Date.parse(row.observed)>staleAfter}}
}
