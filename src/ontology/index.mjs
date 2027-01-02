const item='occurrence module fixture feature'
const location='deck row pairPosition seatPosition zone'
const subject=item+' connection'
const terms=new Map()
export const media={
  power:['suppliesPowerTo','poweredFrom'],data:['sendsContentTo','receivesContentFrom'],
  supply:['suppliesAirTo','suppliedAirFrom'],return:['returnsAirTo','collectsAirFrom'],
  call:['signalsCallTo','receivesCallFrom'],release:['commandsReleaseOf','receivesReleaseFrom'],
  oxygen:['suppliesOxygenTo','receivesOxygenFrom']
}
function term(name,inverse,from,to,mode='inspect',unique=false){
  terms.set(name,freeze({name,inverse,from:from.split(' '),to:to.split(' '),mode,unique}))
}
term('instanceOf','hasInstance','occurrence','definition','inspect',true)
term('opensAt','openingFor','occurrence','opening','inspect',true)
term('usesProfile','profileOf','occurrence','profile','inspect',true)
for(const [name,inverse] of [
  ['alignedWithPassage','alignedWithDoor'],['referencesFrame','referencedByCrossbeam'],
  ['referencesCrossbeam','referencedByRail'],['boundedByRail','boundsPanel'],
  ['acrossAisleFrom','acrossAisleFrom'],['nextAft','nextForward'],['railBelow','belowSeatPair'],
  ['adjacentPassage','adjacentSeatPair'],['sourceEndOf','hasSourceEquipment'],
  ['targetEndOf','hasTargetEquipment'],['abovePair','overheadLight'],['hostedByPair','hostsEquipment'],
  ['associatedPair','hasLocalAirEquipment'],['fittedInPanel','panelFitting'],['localPlenum','plenumFor'],
  ['lightingUnit','lightingFor'],['storedBehind','stores']
])term(name,inverse,'occurrence','occurrence')
term('partOf','hasPart','module occurrence','occurrence module','composition',true)
term('featureOf','hasFeature','feature',item+' deck','composition',true)
term('locatedIn','containsLocation',location+' occurrence',location,'location',true)
term('occupiesPair','occupiedByPair','occurrence','pairPosition','location',true)
term('assignedTo','hasAssignment',item+' pairPosition','seatPosition pairPosition zone','location')
term('serves','servedBy',item,'seatPosition pairPosition deck occurrence')
term('associatedWith','hasAssociation',item,subject)
term('hingedTo','hingeFor','feature','feature')
term('seatedIn','receivesFoot','feature','feature','attachment',true)
term('mountedOn','carries',item,item,'attachment')
term('supportedBy','supports',item,'occurrence','attachment')
term('retainedBy','retains','occurrence','fixture')
term('coveredBy','covers','occurrence','fixture')
term('fixtureFor','hasFixture','fixture','occurrence','inspect',true)
term('hasInterface','interfaceOf','occurrence','interface')
term('usesSocket','socketFor','interface','feature')
term('startsAt','originates','connection','interface','inspect',true)
term('endsAt','terminates','connection','interface','inspect',true)
term('carriedBy','carriesConnection','connection','occurrence','inspect',true)
term('follows','describesConnection','connection','route')
term('sectionOf','hasSection','section','route','composition',true)
term('routeOwner','ownsRouteSection','section',item+' deck','inspect',true)
term('flexTarget','receivesFlexibleSection','section',item)
term('belongsToSystem','includesMember',subject,'system')
term('depicts','depictedBy','representation',subject+' route deck')
term('functionOf','hasFunction','function','occurrence','inspect',true)
term('requiresService','requiredBy','function','requirement','requirement')
term('boundTo','satisfiesInput','requirement','interface','requirement',true)
for(const [medium,[name,inverse]] of Object.entries(media))term(name,inverse,'occurrence','occurrence',medium)
for(const [name,inverse,to] of [
  ['actsOn','actedOnBy','occurrence'],['usesFixture','fixtureUsedBy','fixture'],
  ['indexedUnder','indexesTask','occurrence'],['precedes','requiresPriorTask','task'],
  ['requiresMaterial','neededFor','material'],['includedInScope','showsWork',subject],
  ['assignedWorkArea','includesWork','area'],['inPackage','packageContains','package']
])term(name,inverse,'task',to,name==='precedes'?'precedence':'work',name==='assignedWorkArea')
term('reportsOn','hasObservation','observation','task material occurrence finding connection')
term('findingOn','hasFinding','finding','task')
term('installedAt','installedItem','installed','occurrence connection')
term('supersedes','supersededBy','installed','installed')
export function vocabulary(name){return terms.get(name)}
export const key=(design,type,...slots)=>JSON.stringify([design,type,...slots])
export const sorted=object=>Object.entries(object).sort(([a],[b])=>a<b?-1:a>b?1:0)
export function canonical(value){
  if(Array.isArray(value))return value.map(canonical)
  if(value&&typeof value==='object')return Object.fromEntries(sorted(value).map(([k,v])=>[k,canonical(v)]))
  return value
}
export function freeze(value){
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    for(const field of Object.values(value))freeze(field)
    Object.freeze(value)
  }
  return value
}
export function evidence(artifact,locator,origin='authored',extra={}){
  if(!artifact||!locator)throw Error('Missing evidence locator')
  return {artifact,locator,origin,version:1,...extra}
}
export function source(path,extra={}){
  return evidence('data/aircraft.json','/'+path,'authored',extra)
}
export function verifyProof(root,lookup){
  const visiting=new Set(),seen=new Set()
  function visit(id){
    if(visiting.has(id))throw Error('Cyclic proof '+id)
    if(seen.has(id))return
    const row=lookup(id)
    if(!row?.evidence.length)throw Error('Ungrounded proof '+id)
    if(row.evidence.some(e=>!e.artifact||!e.locator||!e.version||
      (e.origin==='derived'&&(!row.premises?.length||!row.derivation?.rule||!row.derivation.version))))
      throw Error('Ungrounded derivation '+id)
    visiting.add(id)
    for(const premise of row.premises)visit(premise)
    visiting.delete(id)
    seen.add(id)
  }
  visit(root)
  return [...seen]
}
export function createIndex(design,base){
  const entities=new Map(),aliases=new Map(),relations=new Map(),adjacent=new Map()
  const parents=new Map(),unique=new Map(),conflicts=new Set(),coverage=new Map()
  const ref=(type,id)=>key(design,type,id)
  const entity=id=>entities.get(id)||base?.entity(id)
  function add(type,id,title,data,proof,slots=[id]){
    const uid=key(design,type,...slots)
    if(entities.has(uid)||base?.entity(uid))throw Error('Duplicate '+uid)
    if(!proof?.artifact||!proof.locator)throw Error('Missing evidence '+uid)
    const geometry=type==='occurrence'?(data.center||data.pos?'modeled':data.anchor?'local detail':'logical'):
      type==='module'||type==='feature'||type==='fixture'?'illustrative':
      type==='connection'?data.provenance:type==='route'||type==='section'?'polyline':'none'
    const entry=freeze({key:uid,design,type,id,title,geometry,properties:structuredClone(data),evidence:structuredClone(proof)})
    entities.set(uid,entry)
    if(!aliases.has(id))aliases.set(id,[])
    aliases.get(id).push(uid)
    return uid
  }
  function resolve(id,type){
    const matches=[...(aliases.get(id)||[]),...(base?.resolve(id).matches||[])].filter(k=>!type||entity(k).type===type)
    return {status:matches.length===1?'known':matches.length?'ambiguous':'unresolved',matches,key:matches.length===1?matches[0]:undefined}
  }
  function record(locator,targets,disposition='resolved',reason=''){
    if(coverage.has(locator)||!targets.length)throw Error('Invalid coverage '+locator)
    coverage.set(locator,freeze({locator,targets,disposition,reason,multiplicity:targets.length}))
  }
  function link(a,term,b,proof,qualifiers={},premises=[]){
    const spec=terms.get(term),left=entity(a),right=entity(b)
    if(!spec||!left||!right||!spec.from.includes(left.type)||!spec.to.includes(right.type)||a===b)
      throw Error('Invalid '+term+' '+a+' → '+b)
    if(!proof?.locator||!proof.artifact)throw Error('Missing evidence '+term)
    if(term==='startsAt'||term==='endsAt'){
      const direction=term==='startsAt'?'out':'in'
      if(right.properties.direction!==direction||right.properties.medium!==left.properties.medium||
        entity(right.properties.owner)?.id!==left.properties[direction==='out'?'source':'target'])
        throw Error('Reversed or mismatched interface '+a)
    }
    if(term==='boundTo'&&(left.properties.owner!==right.properties.owner||
      left.properties.medium!==right.properties.medium||right.properties.direction!=='in'))throw Error('Wrong service binding '+b)
    if(term==='hasInterface'&&right.properties.owner!==a)throw Error('Wrong interface owner '+b)
    if(term==='partOf'&&right.properties.kind==='Seats'&&left.type!=='module')throw Error('Invalid seat child '+a)
    if(term==='railBelow'&&(left.properties.kind!=='Seats'||right.properties.kind!=='Rails'))throw Error('Invalid rail relationship '+a)
    if(term==='storedBehind'&&(!left.id.startsWith('MASK-')||!right.id.startsWith('DOOR-')))throw Error('Invalid stowage '+a)
    if(term==='seatedIn'&&(left.title!=='foot'||!['structural profile','demo rail extension'].includes(right.title)||
      left.properties.attachment!==qualifiers.interface||proof.origin!=='authored'))throw Error('Invalid foot interface '+a)
    if(['mountedOn','supportedBy'].includes(term)&&(!qualifiers.interface||!['authored','CPACS'].includes(proof.origin)))
      throw Error('Unverified attachment '+a)
    if(spec.inverse===term&&a>b)[a,b]=[b,a]
    const id=JSON.stringify([design,a,term,b,canonical(qualifiers)])
    if(relations.has(id)){
      const existing=relations.get(id)
      if(!existing.evidence.some(e=>JSON.stringify(e)===JSON.stringify(proof)))existing.evidence.push(proof)
      return id
    }
    if(premises.some(p=>!relations.has(p)))throw Error('Unknown premise '+term)
    if(['partOf','featureOf','sectionOf','locatedIn','precedes'].includes(term)){
      const pending=[b],visited=new Set()
      while(pending.length){
        const next=pending.pop()
        if(next===a)throw Error('Relationship cycle '+term)
        if(visited.has(next))continue
        visited.add(next)
        pending.push(...(parents.get(next)||[]))
      }
      if(!parents.has(a))parents.set(a,[])
      parents.get(a).push(b)
    }
    if(spec.unique){
      const group=JSON.stringify([a,term])
      const previous=unique.get(group)
      if(previous&&relations.get(previous).object!==b){
        conflicts.add(previous)
        conflicts.add(id)
      }
      unique.set(group,id)
    }
    const row={id,subject:a,term,object:b,qualifiers,evidence:[proof],premises,
      derivation:premises.length?{rule:term,version:1}:undefined}
    relations.set(id,row)
    for(const [owner,target,label] of [[a,b,term],[b,a,spec.inverse]]){
      if(!adjacent.has(owner))adjacent.set(owner,[])
      adjacent.get(owner).push({target,label,assertion:id})
    }
    return id
  }
  function finish(){
    for(const node of entities.values()){
      if(node.type!=='connection')continue
      const links=adjacent.get(node.key)||[]
      for(const term of ['startsAt','endsAt']){
        if(links.filter(l=>l.label===term).length!==1)throw Error('Incomplete transfer '+node.id)
      }
    }
    for(const row of relations.values())freeze(row)
    for(const entries of adjacent.values())freeze(entries)
    const neighbors=(id,label)=>[...(adjacent.get(id)||[]),...(base?.neighbors(id)||[])].filter(n=>!label||n.label===label)
    return Object.freeze({design,ref,entity,resolve,neighbors,assertion:id=>relations.get(id)||base?.assertion(id),
      entities:()=>entities.values(),assertions:()=>relations.values(),coverage:()=>coverage.values(),
      conflicts:()=>[...conflicts,...(base?.conflicts()||[])],count:entities.size,relationCount:relations.size})
  }
  return {design,ref,entity,resolve,add,link,record,finish}
}
