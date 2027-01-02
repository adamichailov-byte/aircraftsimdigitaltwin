import {media,verifyProof,freeze} from './index.mjs'

const workTypes=new Set(['task','material','area','package','observation','installed','finding'])
const ordered=(a,b)=>a<b?-1:a>b?1:0
const missing=(status,reason)=>({status,reason,matches:[],paths:[],truncated:false})
function context(design,options){
  const {build}=options
  if(build&&build.configuration!==design.design)throw Error('Wrong build configuration')
  return build?.index||design
}
function lookup(db,subject,type){
  if(db.entity(subject)&&(!type||db.entity(subject).type===type))return {status:'known',key:subject}
  return db.resolve(subject,type)
}
export function explain(db,id){
  return verifyProof(id,db.assertion).map(db.assertion)
}
function evidenceFor(db,ids){
  const result=new Map()
  for(const id of ids)for(const assertion of explain(db,id))result.set(assertion.id,assertion)
  return [...result.values()]
}
export function inspect(design,subject,options={}){
  const db=context(design,options)
  const found=lookup(options.type||db.entity(subject)?db:design,subject,options.type)
  if(!found.key)return {...missing(found.status,'Choose a typed subject'),candidates:found.matches}
  const entity=db.entity(found.key)
  if(!options.build&&workTypes.has(entity.type))return missing('inapplicable','Select an aircraft build for work records')
  const conflicts=new Set(db.conflicts())
  const all=db.neighbors(found.key)
  const neighbors=all.filter(n=>options.build||!workTypes.has(db.entity(n.target).type))
    .filter(n=>!options.terms||options.terms.includes(n.label))
    .sort((a,b)=>ordered(a.label,b.label)||ordered(a.target,b.target))
  const matches=neighbors.map(n=>({label:n.label,target:db.entity(n.target),assertion:db.assertion(n.assertion),
    status:conflicts.has(n.assertion)?'conflicting':'known'}))
  const gaps=[]
  let attachment
  for(const fn of db.neighbors(entity.key,'hasFunction')){
    for(const need of db.neighbors(fn.target,'requiresService')){
      const inputs=db.neighbors(need.target,'boundTo')
      if(inputs.length!==1)gaps.push('Required '+db.entity(need.target).properties.medium+
        (inputs.length?' has conflicting inputs.':' has no modeled input.'))
    }
  }
  if(entity.properties.kind==='Seats'){
    attachment=seatAttachments(db,entity.key)
    if(attachment.unmapped.length)gaps.push('The model does not specify which feet attach to which rails.')
  }
  if(['ATT','CALL-CTRL','RELEASE'].includes(entity.id))gaps.push('No deck location is specified.')
  if(entity.type==='connection'&&entity.properties.boundary)gaps.push('Route ends at '+entity.properties.boundary+'.')
  if(entity.type==='connection'&&entity.properties.provenance==='Logical connection only')gaps.push('No drawn route.')
  const scoped=all.filter(n=>n.label==='showsWork')
  const observations=options.build?all.filter(n=>n.label==='hasObservation').map(n=>db.entity(n.target)):undefined
  const current=observations?.filter(n=>options.build.current(n.id)===n.key)
  const workState=entity.type==='task'?options.build?.state(entity.id):undefined
  const work=options.build?scoped.map(n=>options.build.state(db.entity(n.target).id)):undefined
  if(options.build&&!work.length&&['occurrence','module','connection','fixture'].includes(entity.type))
    gaps.push('No work scope is linked to this item.')
  return freeze({status:matches.some(n=>n.status==='conflicting')?'conflicting':'known',subject:entity,
    design:design.design,aircraft:options.build?.aircraft,revision:options.build?.revision,
    attachment,matches,paths:matches.map(n=>[n.assertion.id]),gaps,work,workState,current,truncated:false,
    evidence:evidenceFor(db,matches.map(n=>n.assertion.id))})
}
export function trace(design,subject,medium,direction='upstream',options={}){
  if(!Object.hasOwn(media,medium)||!['upstream','downstream'].includes(direction))throw Error('Unknown traversal')
  const found=lookup(design,subject,options.type)
  if(!found.key)return {...missing(found.status,'Choose a typed subject'),candidates:found.matches}
  const node=design.entity(found.key)
  const requirements=design.neighbors(node.key,'hasFunction').flatMap(fn=>design.neighbors(fn.target,'requiresService'))
    .filter(n=>design.entity(n.target).properties.medium===medium).map(n=>design.assertion(n.assertion))
  const reverse=direction==='upstream'
  const label=media[medium][reverse?1:0]
  const limit=options.depth??Infinity
  if(limit!==Infinity&&(!Number.isInteger(limit)||limit<0))throw Error('Invalid depth')
  const queue=[],paths=[],visited=new Set()
  if(node.type==='connection'){
    if(node.properties.medium!==medium)return missing('inapplicable','Connection uses a different medium')
    const start=design.ref('occurrence',node.properties[reverse?'target':'source'])
    const first=design.neighbors(start,label).find(n=>design.assertion(n.assertion).qualifiers.connection===node.key)
    if(!first)throw Error('Unresolved transfer '+node.id)
    queue.push({key:start,steps:[],only:first.assertion})
  }else if(node.type==='occurrence')queue.push({key:found.key,steps:[]})
  else return missing('inapplicable','Choose equipment or a transfer')
  let truncated=false
  const conflicts=new Set(design.conflicts())
  while(queue.length){
    const {key,steps,only}=queue.shift()
    if(visited.has(key))continue
    visited.add(key)
    const links=design.neighbors(key,label).filter(n=>!only||n.assertion===only).sort((a,b)=>ordered(a.target,b.target))
    if(steps.length>=limit){
      truncated||=!!links.length
      continue
    }
    for(const link of links){
      if(conflicts.has(link.assertion))return missing('conflicting','Multiple incompatible relationships')
      const assertion=design.assertion(link.assertion)
      const transfer=design.entity(assertion.qualifiers.connection)
      const step={from:key,to:link.target,transfer,assertion:link.assertion}
      const path=[...steps,step]
      paths.push(path)
      queue.push({key:link.target,steps:path})
    }
  }
  if(!paths.length&&!truncated){
    if((reverse&&['BUS','PACK','RELEASE'].includes(node.id)||!reverse&&node.id==='OUT')&&design.neighbors(node.key,media[medium][reverse?0:1]).length)
      return {...missing('outside modeled boundary','The modeled path ends at '+node.id),evidence:node.evidence}
    if(node.id.startsWith('USB-')&&medium==='data')return {...missing('explicitly absent','USB charging has no modeled data path'),evidence:node.evidence}
    return {...missing('unknown','No matching '+medium+' relationship in this direction'),requirements}
  }
  const matches=[...new Set(paths.map(path=>design.entity(path.at(-1).to)))]
  const boundaries=paths.flatMap(p=>{
    const transfer=p.at(-1).transfer
    return transfer.properties.boundary||transfer.properties.provenance==='Logical connection only'?[transfer.id]:[]
  })
  const coverage=boundaries.length?'partial geometry':'modeled paths'
  return freeze({subject:node,design:design.design,status:'known',medium,direction,paths,matches,truncated,boundaries,coverage,requirements,
    evidence:evidenceFor(design,paths.map(p=>p.at(-1).assertion))})
}
export function sharedSources(design,a,b,medium,options={}){
  const left=trace(design,a,medium,'upstream',options),right=trace(design,b,medium,'upstream',options)
  const common=left.matches.filter(n=>right.matches.includes(n))
  const nearest=common.filter(n=>!common.some(other=>other!==n&&trace(design,other.key,medium,'upstream',options).matches.includes(n)))
  return {status:common.length?'known':'unknown',nearest,common,left,right}
}
export function sharedSpans(design,a,b){
  return design.segments().filter(s=>[a,b].every(id=>s.links.some(link=>link.id===id)))
}
export function impact(design,subject,medium){
  const result=trace(design,subject,medium,'downstream')
  const direct=result.paths.filter(p=>p.length===1).map(p=>design.entity(p[0].to))
  const requirements=result.matches.flatMap(item=>design.neighbors(item.key,'hasFunction').flatMap(fn=>
    design.neighbors(fn.target,'requiresService').filter(n=>design.entity(n.target).properties.medium===medium)
      .map(n=>({function:design.entity(fn.target),requirement:design.assertion(n.assertion)}))))
  return {...result,direct,requirements,interpretation:'Potential exposure under the modeled topology'}
}
export function releaseStorage(design){
  const release=trace(design,'RELEASE','release','downstream')
  const paths=release.paths.flatMap(path=>design.neighbors(path.at(-1).to,'stores').map(storage=>({
    lid:design.entity(path.at(-1).to),mask:design.entity(storage.target),
    assertions:[...path.map(step=>step.assertion),storage.assertion]
  })))
  return {paths,interpretation:'Storage behind commanded lids',evidence:evidenceFor(design,paths.flatMap(p=>p.assertions))}
}
export function compareDesigns(a,b){
  const changes=[]
  for(const type of ['occurrence','connection','task','material']){
    const left=[...a.entities()].filter(n=>n.type===type)
    const right=[...b.entities()].filter(n=>n.type===type)
    for(const id of new Set([...left,...right].map(n=>n.id))){
      const before=a.entity(a.ref(type,id)),after=b.entity(b.ref(type,id))
      if(JSON.stringify(before?.properties)!==JSON.stringify(after?.properties))changes.push({type,id,before,after})
    }
  }
  function constraints(db){
    return new Map([...db.assertions()].filter(n=>n.term==='precedes').map(n=>[
      JSON.stringify([db.entity(n.subject).id,db.entity(n.object).id,n.qualifiers]),n]))
  }
  const left=constraints(a),right=constraints(b)
  for(const id of new Set([...left.keys(),...right.keys()])){
    if(!left.has(id)||!right.has(id))changes.push({type:'precedes',id,before:left.get(id),after:right.get(id)})
  }
  return changes
}
export function descendants(design,subject){
  const found=lookup(design,subject)
  if(!found.key)return missing(found.status,'Choose a typed subject')
  const paths=[],seen=new Set([found.key]),queue=[[found.key,[]]]
  while(queue.length){
    const [id,path]=queue.shift()
    for(const edge of design.neighbors(id)){
      if(!['hasPart','hasFeature'].includes(edge.label)||seen.has(edge.target))continue
      seen.add(edge.target)
      const next=[...path,edge.assertion]
      paths.push(next)
      queue.push([edge.target,next])
    }
  }
  return {status:'known',paths,matches:[...seen].slice(1).map(design.entity),truncated:false}
}

export function seatAttachments(db,key){
  const feet=db.neighbors(key,'hasPart').flatMap(n=>db.neighbors(n.target,'hasFeature'))
    .filter(n=>db.entity(n.target).title==='foot').map(n=>n.target)
  const sourceRails=db.neighbors(key,'railBelow').map(n=>n.target)
  const mappings=feet.map(foot=>({foot,interfaces:db.neighbors(foot,'mountedOn')}))
  const rails=[...new Set(mappings.flatMap(m=>m.interfaces.map(n=>n.target)))]
  return {feet,rails,sourceRails,mappings,unmapped:mappings.filter(m=>m.interfaces.length!==1).map(m=>m.foot)}
}
