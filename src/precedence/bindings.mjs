import {verifyProof,vocabulary,freeze} from '../ontology/index.mjs'

// Deliberately exclude order, scope, packages, reports and spatial proximity.
const allowed=new Set(['actsOn','usesFixture','featureOf','seatedIn','mountedOn','coveredBy','retainedBy','fixtureFor',
  'startsAt','endsAt','carriedBy','sourceEndOf','targetEndOf','hostedByPair','localPlenum',
  'partOf','fittedInPanel','storedBehind','suppliesAirTo','suppliesOxygenTo','commandsReleaseOf',
  'signalsCallTo','suppliesPowerTo','sendsContentTo'])
export function bindings(db){
  const rows=new Map(),bySubject=new Map(),conflicts=new Set(db.conflicts())
  const items=[...db.entities()].filter(n=>['occurrence','connection','task'].includes(n.type))
    .sort((a,b)=>a.key.localeCompare(b.key,'en'))
  const tasks=items.filter(n=>n.type==='task').map(n=>n.id)
  const lookup=id=>rows.get(id)
  for(const row of db.assertions()){
    if(!allowed.has(row.term)||conflicts.has(row.id))continue
    rows.set(row.id,row)
    for(const [key,label,target] of [[row.subject,row.term,row.object],[row.object,vocabulary(row.term).inverse,row.subject]]){
      if(!bySubject.has(key))bySubject.set(key,new Map())
      const index=bySubject.get(key)
      if(!index.has(label))index.set(label,[])
      index.get(label).push({target,id:db.entity(target).id,assertion:row.id})
    }
  }
  const links=(key,term)=>bySubject.get(key)?.get(term)||[]
  const edges=new Map(),gaps=[]
  function scope(subject){
    const gap=(reason,task)=>gaps.push({subject:subject.id,reason,task})
    function single(matches,label,task){
      if(matches.length!==1){
        gap((matches.length?'Ambiguous ':'Missing ')+label,task)
        return
      }
      return matches[0]
    }
    function action(key,verb,workpiece=db.entity(key).id){
      const id=verb+':'+workpiece
      return single(links(key,'actedOnBy').filter(a=>a.id===id),'operation '+id,id)
    }
    function propose(rule,before,after,reason,facts){
      if(!before||!after||facts.some(f=>!f))return
      if(before.id===after.id)throw Error('Self order '+before.id)
      const assertions=new Set()
      for(const fact of [before,after,...facts]){
        for(const id of verifyProof(fact.assertion,lookup)){
          const row=lookup(id)
          if([row.subject,row.object].some(k=>db.entity(k).design!==db.design)||
            row.evidence.some(e=>!(row.term==='featureOf'&&e.origin==='depiction')&&!['imported','derived','authored','CPACS'].includes(e.origin)||
              (e.origin==='imported'&&(!['actsOn','usesFixture'].includes(row.term)||!e.rule))))
            throw Error('Unsupported order premise '+id)
          assertions.add(id)
        }
      }
      const key=JSON.stringify([before.id,after.id])
      if(!edges.has(key))edges.set(key,{configuration:db.design,before:before.id,after:after.id,proofs:[]})
      edges.get(key).proofs.push({rule,version:1,subject:subject.key,reason,
        policy:'RA-52 demo assumption',assertions:[...assertions].sort()})
    }
    return {single,action,propose,gap}
  }
  function finish(){
    const sorted=[...edges.values()].sort((a,b)=>a.before.localeCompare(b.before,'en')||a.after.localeCompare(b.after,'en'))
    for(const e of sorted)e.proofs.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b),'en'))
    return freeze({configuration:db.design,tasks,edges:sorted,gaps})
  }
  return {items,links,entity:db.entity,scope,finish,assertion:n=>lookup(n.assertion),connection:n=>lookup(n.assertion).qualifiers.connection}
}
