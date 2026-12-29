// Each wire is a node so picking a physical segment and its schematic line share an ID.
export function network(model) {
 const nodes=model.nodes, parent={}, children={}
 for(const {a,b,kind} of model.edges)if(kind==='Feeds'){
   parent[b]=a
   ;(children[a]??=[]).push(b)
 }
 const loads=id=>(children[id]||[]).map(w=>children[w][0])
 function trace(id){
   const path=[]
   for(let i=id;i;i=parent[i])path.unshift(i)
   const downstream=[]
   function visit(i){for(const child of children[i]||[]){downstream.push(child);visit(child)}}
   visit(id)
   return {path,downstream,active:new Set([...path,...downstream])}
 }
 function draw(root,current,active,select){
   const item=(id,content)=>'<g tabindex="0" role="button" aria-label="'+nodes[id].title+'" data-id="'+id+'" class="'+(current===id?'picked':active.has(id)?'lit':'')+'"><title>'+nodes[id].title+'</title>'+content+'</g>'
   const unit=(id,x,y,w,label)=>item(id,`<rect x="${x-w/2}" y="${y-13}" width="${w}" height="26" rx="5"/><text x="${x}" y="${y+4}">${label}</text>`)
   const cable=(to,d)=>item(parent[to],`<path class="hit" d="${d}"/><path d="${d}"/>`)
   let wires='',boxes=''
   const pdu=loads('BUS')[0]
   boxes+=unit('BUS',45,98,76,'Supply')+unit(pdu,144,98,56,'PDU')
   wires+=cable(pdu,'M83 98H116')
   loads(pdu).forEach((box,i)=>{
     const y=26+48*i, label=nodes[box].title.replace(' box','')
     boxes+=unit(box,268,y,110,label)
     wires+=cable(box,`M172 ${89+6*i} H${183+(i%3===0?0:14)} V${y} H213`)
     loads(box).forEach((lamp,j)=>{
       const x=363+62*j
       const lane=y-8-j*1.7
       wires+=cable(lamp,`M323 ${y-1-j*1.8} L335 ${lane} H${x} V${y-6}`)
       boxes+=unit(lamp,x,y+7,48,lamp.slice(3).replace(/^0/,''))
     })
   })
   root.innerHTML='<svg viewBox="0 0 770 200" aria-label="Cabin lighting connections">'+wires+boxes+'</svg>'
   root.querySelectorAll('g').forEach(g=>{
      const pick=()=>select(g.dataset.id)
      g.onclick=pick
      g.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();pick();root.querySelector('[data-id="'+g.dataset.id+'"]')?.focus()}}
   })
 }
 return {trace,draw}
}
