export const build = Object.freeze({aircraft:'RA-52-001', configuration:'RA-52-A'})
export function indexById(records){
  const index = new Map()
  for(const record of records){
    if(!record.id || index.has(record.id)) throw Error('Duplicate or missing ID '+record.id)
    index.set(record.id,record)
  }
  return index
}

export function identities(model,graph){
  const parts = indexById(Object.values(model.nodes))
  for(const device of graph.nodes ? Object.values(graph.nodes) : []){
    const existing = parts.get(device.id)
    if(existing && (!device.existing || !existing.system)) throw Error('Unmapped alias '+device.id)
    parts.set(device.id,{...existing,...device})
  }
  const links = indexById(graph.edges)
  for(const edge of links.values()){
    const {source,target,cable,medium} = edge
    if(!graph.nodes[source] || !graph.nodes[target] || !medium || source===target)
      throw Error('Invalid interface '+edge.id)
    if(cable && (!parts.get(cable)?.route ||
      ![[source,cable],[cable,target]].every(([a,b])=>model.edges.some(e=>e.kind==='Feeds'&&e.a===a&&e.b===b))))
      throw Error('Unmatched cable '+cable)
  }
  return {parts,links}
}

export function validateWork(tasks,precedence,parts){
  const predecessors = new Map()
  for(const task of tasks.values()){
    if(!task.parts.length || task.parts.some(id=>!parts.has(id))) throw Error('Unknown part '+task.id)
    predecessors.set(task.id,[])
  }
  for(const edge of precedence){
    if(!tasks.has(edge.before)||!tasks.has(edge.after)||!edge.why||!edge.basis) throw Error('Invalid work constraint')
    predecessors.get(edge.after).push(edge)
  }
  const visiting = new Set(), checked = new Set()
  function visit(id){
    if(checked.has(id)) return
    if(visiting.has(id)) throw Error('Work cycle '+id)
    visiting.add(id)
    for(const edge of predecessors.get(id)) visit(edge.before)
    visiting.delete(id)
    checked.add(id)
  }
  for(const id of tasks.keys()) visit(id)
  return predecessors
}
