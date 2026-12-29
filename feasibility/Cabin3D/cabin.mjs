/** The cabin owns completion facts. A light exercise is a view of those facts. */
import {exercise} from './exercise.mjs'

export function cabinState(model,storage){
 const key='cabin-atlas.ra52.installations.v1'
 const done=new Set(),lights=new Map(),branches=new Map()
 const {precedence,tasks}=model.manufacturing
 const allowed=new Set()
 for(const n of Object.values(model.nodes).filter(n=>n.kind==='Lights')){
   const {source,wire,order}=exercise(model,n.id)
   const item={id:n.id,source,wire,order}
   lights.set(n.id,item)
   if(!branches.has(source))branches.set(source,[])
   branches.get(source).push(item)
   order.forEach(id=>allowed.add(id))
 }
 let persistent=!!storage
 try{
   const saved=JSON.parse(storage?.getItem(key)??'[]')
   if(Array.isArray(saved))for(const id of saved)if(allowed.has(id))done.add(id)
   // Drop stale facts if the plan has gained new prerequisites.
   let count
   do{
     count=done.size
     for(const e of precedence)if(!done.has(e.before))done.delete(e.after)
   }while(done.size<count)
 }catch{persistent=false}
 function save(){
   try{storage?.setItem(key,JSON.stringify([...done]))}catch{persistent=false}
 }
 const ready=id=>!done.has(id)&&precedence.every(e=>e.after!==id||done.has(e.before))
 function describe(l){
   const join='join:'+l.wire
   const waiting=precedence.filter(e=>e.after===join&&!done.has(e.before))
   const next=l.order.filter(ready)
   const local=next.filter(k=>!k.endsWith(':'+l.source))
   const progress=l.order.filter(k=>done.has(k)).length
   return {next,local,waiting,progress,connected:done.has(join),canConnect:ready(join),
     label:done.has('close:'+l.wire)?'Complete':done.has('inspect:'+l.wire)?'Ready to close':
       done.has(join)?'Ready to inspect':ready(join)?'Ready to connect':
       done.has('mount:'+l.id)?'Light mounted':done.has('retain:'+l.wire)?'Harness secured':
       done.has('route:'+l.wire)?'Harness routed':'Pending'}
 }
 function branch(source){
   const list=branches.get(source)
   const mounted=done.has('mount:'+source)
   const readyLights=list.filter(l=>describe(l).canConnect)
   const connected=list.filter(l=>describe(l).connected)
   const pending=list.filter(l=>!describe(l).connected)
   const unlocked=list.filter(l=>{const w=describe(l).waiting;return w.length===1&&w[0].before==='mount:'+source})
   const lightNames=items=>items.map(l=>model.nodes[l.id].title.replace('Light ','')).join(', ')
   const label=mounted?'Mounted':'Not mounted'
   const message=mounted?
     'Box mounted for all '+list.length+' lights. '+readyLights.length+' ready to connect, '+connected.length+' connected, '+(pending.length-readyLights.length)+' still need local work.':
     'Mounting this box clears one requirement for all '+list.length+' lights. '+unlocked.length+' would be ready to connect immediately.'
   const available=mounted?readyLights:unlocked
   return {mounted,label,message:message+(available.length?' '+(mounted?'Ready now: ':'Would unlock: ')+lightNames(available)+'.':''),readyLights,connected}
 }
 function lampFor(id){
   if(lights.has(id))return lights.get(id)
   return [...lights.values()].find(l=>l.wire===id)
 }
 function status(id){
   const l=lights.get(id)
   if(l&&describe(l).canConnect)return 'ready'
   if(l&&describe(l).connected)return 'connected'
   if(done.has('mount:'+id)||done.has('route:'+id))return 'installed'
   return 'planned'
 }
 return {done,lights,branches,describe,branch,lampFor,status,save,ready,
   get persistent(){return persistent},
   resetLight(light){
     const l=lights.get(light)
     for(const id of l.order)if(!id.endsWith(':'+l.source))done.delete(id)
     save()
   },
   clear(){done.clear();save()},
   canUndo(id){return !precedence.some(e=>e.before===id&&done.has(e.after))},
   title(id){return tasks[id].title}
 }
}
