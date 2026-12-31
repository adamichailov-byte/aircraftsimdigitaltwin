import {functions, media} from './systemGraph.mjs'

export const labels = {
  power:'Power',data:'Data',supply:'Supply',return:'Return',
  call:'Call',oxygen:'Oxygen',release:'Release',houses:'Stows'
}

// Each lane follows existing directed links. An alternate inlet or outlet is
// exposed in the branch list, including the two return paths at the collector.
export function pathsFor(graph,subject,medium='both',expand=false){
  const selected=graph.edges.find(e=>e.id===subject)
  const id=selected?.target||subject
  const paths=[]
  const incident=graph.edges.filter(e=>e.source===id||e.target===id)
  const types=new Set(incident.map(e=>e.medium))
  const door=incident.find(e=>e.medium==='houses')?.source
  if(door) types.add('release')
  if(types.has('call'))types.add('power')
  for(const type of Object.keys(labels)){
    if(!types.has(type)||medium!=='both'&&type!==medium)continue
    const edges=graph.edges.filter(e=>e.medium===type)
    let anchor=id
    if(type==='release'&&door)anchor=door
    if(type==='power'&&!incident.some(e=>e.medium==='power')){
      anchor=incident.find(e=>e.medium==='call')?.target
    }
    const upstream=[],outgoing=[],alternates=[],seen=new Set()
    let cursor=anchor
    while(!seen.has(cursor)){
      seen.add(cursor)
      const incoming=edges.filter(e=>e.target===cursor)
      const edge=incoming.find(e=>e.id===subject)||incoming[0]
      if(!edge)break
      upstream.unshift(edge)
      if(cursor===anchor||type==='return')alternates.push(...incoming.filter(e=>e!==edge))
      cursor=edge.source
    }
    cursor=anchor
    const follow=['call','return'].includes(type)
    while(!outgoing.some(e=>e.source===cursor)){
      const next=edges.filter(e=>e.source===cursor)
      const edge=next.find(e=>e.id===subject)||next[0]
      if(!edge)break
      outgoing.push(edge)
      alternates.push(...next.filter(e=>e!==edge))
      if(!follow)break
      cursor=edge.target
    }
    if(!upstream.length&&!outgoing.length)continue
    const branches=expand?[...new Set(alternates)]:[]
    paths.push({type,upstream,outgoing,branches,count:1+alternates.length,anchor})
  }
  return paths
}

export function diagramGroups(graph){
  return Object.entries(functions).map(([key,[title]])=>{
    const edges=graph.edges.filter(e=>e.system===key||e.secondary===key)
    const ids=new Set(edges.flatMap(e=>[e.source,e.target]))
    const groups=new Map()
    for(const id of ids){
      const node=graph.nodes[id]
      const category=node.kind
      if(!groups.has(category))groups.set(category,[])
      groups.get(category).push(node)
    }
    return {key,title,edges,groups}
  })
}

export function drawDiagram(root,graph,subject,options,select){
  const paths=pathsFor(graph,subject,options.medium,options.expand)
  const grid=document.createElement('div')
  grid.className='flow'
  const nodes=new Map()
  const lanes=paths.map(p=>[...p.upstream,...p.outgoing])
  // Show the compartment once between its release signal and stowed mask.
  const release=paths.findIndex(p=>p.type==='release')
  const stow=paths.findIndex(p=>p.type==='houses')
  if(release>=0&&stow>=0&&lanes[release].at(-1)?.target===lanes[stow][0]?.source){
    lanes[release].push(...lanes[stow])
    lanes.splice(stow,1)
  }
  const width=Math.max(0,...lanes.map(lane=>lane.length))
  function add(key,label,col,row,type){
    const b=document.createElement('button')
    b.dataset.subject=key
    b.title=key
    b.textContent=label
    b.className=type||'device'
    b.style.gridColumn=col
    b.style.gridRow=row
    b.setAttribute('aria-pressed',String(subject===key))
    b.onclick=()=>select(key)
    if(type)b.style.setProperty('--lineColor',media[type]?'#'+media[type][1].toString(16):'#c4cbd7')
    grid.append(b)
    return b
  }
  for(const [i,edges] of lanes.entries()){
    let col=1+2*(width-edges.length)
    const row=i+1
    const match=edges.findIndex(e=>nodes.has(e.target))
    if(match>=0)col=nodes.get(edges[match].target).column-2*(match+1)
    if(col<1)col=1
    for(const edge of edges){
      for(const [key,column] of [[edge.source,col],[edge.target,col+2]]){
        const previous=nodes.get(key)
        if(previous?.column===column&&previous.last===row-1){
          previous.button.style.gridRow=previous.first+' / '+(row+1)
          previous.last=row
        }else if(previous?.last!==row){
          const button=add(key,graph.nodes[key].title,column,row)
          nodes.set(key,{button,column,first:row,last:row})
        }
      }
      add(edge.id,edge.cable||labels[edge.medium],col+1,row,edge.medium)
      col+=2
    }
  }
  root.replaceChildren(grid)
  for(const path of paths){
    if(!path.branches.length)continue
    const list=document.createElement('div')
    list.className='branchList'
    for(const edge of path.branches){
      const b=document.createElement('button')
      b.dataset.subject=edge.id
      b.textContent=graph.nodes[edge.source].title+' → '+graph.nodes[edge.target].title+' · '+labels[edge.medium]
      b.onclick=()=>select(edge.id)
      list.append(b)
    }
    root.append(list)
  }
  return paths
}
