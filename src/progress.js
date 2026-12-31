const $=q=>document.querySelector(q)
export function drawProgress(model,cabin,current,select,start,refresh){
 const pane=$('#sequence'),info=$('#info')
 const lamp=cabin.lampFor(current)
 const branchId=lamp?.source||([current,current.slice(2)].find(id=>cabin.branches.has(id)))
 const name=l=>model.nodes[l.id].title.replace('Light ','')
 const entry=(parent,id,title,subtitle)=>{
   const b=document.createElement('button')
   b.dataset.part=id;b.className=cabin.status(id)+(current===id?' picked':'')
   b.innerHTML='<b>'+title+'</b><small>'+subtitle+'</small>'
   b.onclick=()=>select(id)
   parent.append(b)
   return b
 }
 const complete=[...cabin.lights.values()].filter(l=>cabin.done.has('close:'+l.wire)).length
 pane.innerHTML='<div class="heading"><strong>Lighting practice · '+complete+' / 26 finished</strong><small>'+cabin.done.size+' steps saved</small></div>'
 const board=document.createElement('div')
 board.id='branches'
 for(const [source,list] of cabin.branches){
   const row=document.createElement('div')
   if(source===branchId)row.className='selectedBranch'
   const branch=cabin.branch(source)
   entry(row,source,model.nodes[source].title.replace(' box',''),branch.label)
   for(const l of list){
     const desc=cabin.describe(l)
     const b=entry(row,l.id,name(l),desc.progress+'/10')
     b.title=desc.label
     b.setAttribute('aria-label','Light '+name(l)+' · '+desc.label)
   }
   board.append(row)
 }
 pane.append(board)
 const legend=document.createElement('div')
 legend.className='key'
 legend.innerHTML='<span>Planned</span><span>Mounted / routed</span><span>Ready to connect</span><span>Connected</span>'
 pane.append(legend)
 info.innerHTML='<h3>Lighting practice · '+complete+' of 26 finished</h3><h2>'+model.nodes[current].title+'</h2><p>Choose a light to practice installation. Your steps stay separate from Aircraft status.</p>'
 if(lamp){
   const desc=cabin.describe(lamp)
   const button=document.createElement('button')
   button.id='startInstall'
   button.textContent=desc.progress===10?'Review installation':desc.progress?'Continue installation':'Start installation'
   button.onclick=()=>start(lamp.id)
   info.append(button)
   const details=document.createElement('details')
   details.innerHTML='<summary>'+desc.label+' · '+desc.progress+' of 10 steps</summary>'
   if(desc.waiting.length){
     details.innerHTML+='<h3>Connection requires</h3>'
     for(const e of desc.waiting)details.innerHTML+='<p>'+cabin.title(e.before)+'<br><small>'+e.why+'</small></p>'
   }
   if(desc.next.length){
     details.innerHTML+='<h3>Ready now</h3>'
     for(const k of desc.next)details.innerHTML+='<p>'+cabin.title(k)+' · '+k.split(':')[1]+'</p>'
   }
   info.append(details)
 }
 if(branchId){
   const br=cabin.branch(branchId)
   const section=document.createElement(lamp?'details':'div')
   section.id='branchWork'
   section.innerHTML=(lamp?'<summary>Other lights on this branch</summary>':'<h3>'+br.label+'</h3>')+'<p>'+br.message+'</p>'
   for(const l of cabin.branches.get(branchId)){
     const d=cabin.describe(l)
     const b=entry(section,l.id,'Light '+name(l),d.label)
     if(!d.connected&&!d.canConnect){
       const reason=document.createElement('small')
       reason.textContent='Needs '+d.waiting.map(e=>e.before.startsWith('retain:')?'harness retention':e.before.endsWith(branchId)?'box mount':'lamp mount').join(', ')
       b.append(reason)
     }
   }
   info.append(section)
 }else{
   info.insertAdjacentHTML('beforeend','<p>Choose a branch box or light below to explore shared work. Upstream supply installation is outside this exercise.</p>')
 }
 const clear=document.createElement('button')
 clear.id='clearCabin';clear.textContent='Clear cabin progress'
 clear.onclick=()=>{
   if(confirm('Clear installation progress for all 26 lights and four shared boxes?')){
     cabin.clear();refresh()
   }
 }
 info.append(clear)
 $('#status span').textContent=cabin.persistent?'Saved in this browser · fictional cabin':'Temporary session · storage unavailable'
}
