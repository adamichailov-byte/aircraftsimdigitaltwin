import {derive} from './rules.mjs'
import {freeze} from '../ontology/index.mjs'

const cache=new WeakMap()
const pair=e=>JSON.stringify([e.before,e.after])
function adjacency(edges,reverse=false){
  const map=new Map()
  for(const e of edges){
    const from=reverse?e.after:e.before
    if(!map.has(from))map.set(from,[])
    map.get(from).push(e)
  }
  return map
}
function cycle(edges){
  const outgoing=adjacency(edges),active=new Map(),done=new Set(),stack=[]
  function visit(id){
    if(active.has(id))return stack.slice(active.get(id))
    if(done.has(id))return
    active.set(id,stack.length)
    for(const edge of outgoing.get(id)||[]){
      stack.push(edge)
      const found=visit(edge.after)
      if(found)return found
      stack.pop()
    }
    done.add(id)
    active.delete(id)
  }
  for(const id of outgoing.keys()){
    const witness=visit(id)
    if(witness)return witness
  }
  return []
}
// One shortest witness per reachable operation. Preserve original edge direction.
export function walk(result,id,downstream=false){
  const index=adjacency(result.edges,!downstream)
  const paths=new Map([[id,[]]])
  for(const [key,path] of paths){
    for(const edge of index.get(key)||[]){
      const next=downstream?edge.after:edge.before
      if(!paths.has(next))paths.set(next,downstream?[...path,edge]:[edge,...path])
    }
  }
  paths.delete(id)
  return paths
}
export function compare(result,baseline){
  const saved=new Map(baseline.map(e=>[pair(e),e]))
  const generated=new Map(result.edges.map(e=>[pair(e),e]))
  const union=[...new Map([...saved,...generated]).values()]
  const matched=result.edges.filter(e=>saved.has(pair(e)))
  const baselineOnly=baseline.filter(e=>!generated.has(pair(e)))
  const proposalOnly=result.edges.filter(e=>!saved.has(pair(e)))
  const reversed=baselineOnly.filter(e=>generated.has(pair({before:e.after,after:e.before})))
  const cycles={baseline:cycle(baseline),proposal:cycle(result.edges),union:cycle(union)}
  const redundant=[]
  const outgoing=adjacency(union)
  if(!cycles.union.length)for(const e of union){
    if(outgoing.get(e.before).length<2)continue
    const path=walk({edges:union.filter(n=>n!==e)},e.before,true).get(e.after)
    if(path)redundant.push({...e,path})
  }
  return {matched,baselineOnly,proposalOnly,reversed,cycles,redundant}
}
export function orderFor(db){
  if(!cache.has(db)){
    const result=derive(db)
    const baseline=[...db.assertions()].filter(a=>a.term==='precedes')
      .map(a=>({before:db.entity(a.subject).id,after:db.entity(a.object).id,source:a.id}))
    cache.set(db,freeze({...result,comparison:compare(result,baseline)}))
  }
  return cache.get(db)
}
export function explainOrder(db,id,build){
  if(build&&build.configuration!==db.design)throw Error('Wrong build configuration')
  const result=orderFor(db)
  if(!result.tasks.includes(id))throw Error('Unknown task '+id)
  const parents=result.edges.filter(e=>e.after===id)
  const ancestors=walk(result,id),descendants=walk(result,id,true)
  const parallel=result.tasks.filter(t=>t!==id&&!ancestors.has(t)&&!descendants.has(t))
  const {baselineOnly,proposalOnly,cycles}=result.comparison
  const differences=[...baselineOnly,...proposalOnly].filter(e=>e.after===id)
  const subjects=db.neighbors(db.ref('task',id),'actsOn').map(n=>db.entity(n.target))
  const gaps=result.gaps.filter(g=>g.task===id||(!g.task&&subjects.some(n=>n.id===g.subject)))
  const state=build?.state(id)
  const unmet=build?parents.filter(e=>build.state(e.before)?.state!=='Accepted'):[]
  return {id,configuration:db.design,parents,ancestors:[...ancestors],descendants:[...descendants],
    parallel,differences,gaps,cycles,state,unmet,inconsistent:state?.state==='Accepted'&&
      (unmet.length>0||state.gates.some(g=>g.met===false)),
    complete:!gaps.length&&!differences.length&&!cycles.union.length}
}
