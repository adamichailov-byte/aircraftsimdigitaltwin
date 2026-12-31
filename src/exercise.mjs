/** One reversible exercise. Derive every prerequisite from the manufacturing DAG. */
export function exercise(model,light,cabin){
 const {tasks,precedence}=model.manufacturing
 const wire=model.edges.find(e=>e.kind==='Feeds'&&e.b===light).a
 const source=model.edges.find(e=>e.kind==='Feeds'&&e.b===wire).a
 const close='close:'+wire, inspect='inspect:'+wire
 const incoming=id=>precedence.filter(e=>e.after===id)
 const needed=new Set()
 function visit(id){
   if(needed.has(id))return
   for(const e of incoming(id))visit(e.before)
   needed.add(id)
 }
 visit(close)
 // Equipment and cable prep are independent. This is a suggested order only.
 const order=[...needed].sort((a,b)=>{
   const rank=k=>['site','mount','access','route','retain','join','inspect','close'].indexOf(k.split(':')[0])
   return rank(a)-rank(b)
 })
 const done=new Set(order.filter(id=>cabin?.done.has(id))),history=[]
 let early=false
 const missing=id=>incoming(id).filter(e=>!done.has(e.before))
 function attempt(id){
   if(!needed.has(id)||done.has(id)||early||missing(id).length)return false
   done.add(id)
   cabin?.done.add(id)
   cabin?.save()
   history.push(id)
   return true
 }
 return {light,wire,source,order,done,missing,attempt,incoming,close,inspect,
   get early(){return early},
   get closed(){return early||done.has(close)},
   preview(){if(!done.has(inspect))early=true},
   reopen(){early=false},
   get canUndo(){return early||!!history.length&&(!cabin||cabin.canUndo(history.at(-1)))},
   undo(){
     if(!this.canUndo)return
     if(early){early=false;return close}
     const id=history.pop()
     cabin?.done.delete(id)
     cabin?.save()
     done.delete(id)
     return id
   },
   reset(){
     cabin?.resetLight(light)
     done.clear()
     for(const id of order)if(cabin?.done.has(id))done.add(id)
     history.length=0;early=false
   },
   next(){return order.find(k=>!done.has(k)&&!missing(k).length)},
   name(k){return tasks[k].title+(k.startsWith('site:')?' · '+k.split(':')[1]:'')}
 }
}
