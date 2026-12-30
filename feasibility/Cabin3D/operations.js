export function manufacturing(model){
 const {tasks,precedence,plans}=model.manufacturing
 let chosen,owner
 function taskFor(id){
   if(owner!==id){
     owner=id
     chosen=plans[id].find(k=>k.startsWith(model.nodes[id].kind==='Lights'?'join:':model.nodes[id].route?'route:':'mount:'))
   }
   return tasks[chosen]
 }
 function draw(id,refresh,select){
   const $=q=>document.querySelector(q)
   const task=taskFor(id)
   const step=key=>{
     if(!plans[id].includes(key)){
       const target=tasks[key].parts[0]
       owner=target;chosen=key;select(target)
     }else{chosen=key;refresh()}
     $('#info').scrollTop=0
   }
   const detail=document.createElement('div')
   detail.id='operation'
   detail.innerHTML='<hr><h3>Installation · example</h3><strong>'+task.title+'</strong><p>'+task.instruction+'</p><h3>Acceptance check</h3><p>'+task.result+'</p><div id="parts"></div><hr><h3>Related operations</h3>'
   $('#info .row').after(detail)
   for(const key of task.parts){
     const button=document.createElement('button')
     button.textContent=key
     button.title=model.nodes[key].title
     button.onclick=()=>select(key)
     detail.querySelector('#parts').append(button)
   }
   for(const key of plans[id]){
     const button=document.createElement('button')
     button.className='op'+(key===chosen?' active':'')
     button.dataset.task=key
     button.textContent=tasks[key].title
     const label=document.createElement('small')
     label.textContent=tasks[key].parts[0]
     button.append(label)
     button.onclick=()=>step(key)
     detail.append(button)
   }
   const before=precedence.filter(e=>e.after===chosen),after=precedence.filter(e=>e.before===chosen)
   const pane=$('#sequence')
   pane.innerHTML='<div class="heading"><strong>Task precedence</strong><small>Fictional plan · illustrative geometry</small></div><div class="dependencies"></div>'
   const block=(list,direction,label)=>{
     const box=document.createElement('div')
     box.className=direction
     box.innerHTML='<h3>'+label+'</h3>'
     for(const edge of list){
       const key=edge[direction],b=document.createElement('button')
       b.dataset.task=key
       b.innerHTML='<strong>'+tasks[key].title+'</strong><small>'+edge.basis+' · '+tasks[key].parts[0]+'</small><span>'+edge.why+'</span>'
       b.onclick=()=>step(key)
       box.append(b)
     }
     if(!list.length)box.insertAdjacentHTML('beforeend','<p>'+(direction==='before'?'No earlier task in this example.':'End of this installation plan.')+'</p>')
     pane.querySelector('.dependencies').append(box)
   }
   block(before,'before',before.length>1?'Requires all '+before.length:'Requires')
   const here=document.createElement('div')
   here.innerHTML='<h3>Selected task</h3><strong>'+task.title+'</strong><code>'+chosen+'</code>'
   here.className='here'
   pane.querySelector('.dependencies').append(here)
   block(after,'after','Enables')
   pane.scrollTop=0
 }
 return {draw,taskFor,selectTask(id,key){
   if(plans[id]?.includes(key)){owner=id;chosen=key}
 }}
}
