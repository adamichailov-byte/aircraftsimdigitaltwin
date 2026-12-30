const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/0+(?=\d)/g,'')
const order=(a,b)=>a.title.localeCompare(b.title,'en',{numeric:true})
import {functions} from './systemGraph.mjs'
export function catalog(model,graph){
 const categories=[
   ['Passenger service units','#b9a0ff','Overhead assemblies serving each pair of seats. Inspect the fittings and their local connections.'],
   ['Air distribution','#63c4ee','Follow the supply ducts to the vents and the return grilles back to the mixer.'],
   ['Lighting and electrical','#ffc078','Explore distribution equipment, lighting branches, cables and individual reading lights.'],
   ['Entertainment and USB power','#83abff','Inspect seatback screens, charging ports and the electronics below each seat pair.'],
   ['Network and Wi-Fi','#6de0c2','Trace the wired media network and wireless access points.'],
   ['Seating and cabin fittings','#e2c3a6','Explore cabin furnishings, seat pairs and their physical assemblies.'],
   ['Structure','#a7b7c8','Inspect the partial CPACS structural example and its reference relationships.'],
   ['Crew communication','#ce99e6','Trace seat call switches through the controller to the attendant panel.'],
   ['Emergency oxygen','#efda6b','Inspect local mask compartments, release signals and oxygen connections.']
 ].map(([title,color,role],index)=>({title,color,role,index,members:[]}))
 const entries=new Map(),hosts=new Map()
 for(const row of Object.values(model.psu.rows)){
   hosts.set(row.host,row)
   hosts.set(row.light,row)
   for(const id of [row.box,row.lid,row.source])hosts.set(id,row)
   for(const s of row.seats)for(const key of [s.vent,s.lamp,s.mask,s.call,'IFE-'+s.seat,'USB-'+s.seat])hosts.set(key,row)
 }
 function add(n,index,namespace,alias='',extra={}){
   const row=hosts.get(n.id)||hosts.get(n.host)||hosts.get(n.pair)||model.psu.rows[n.row]||model.psu.rows[n.id]
   const seat=typeof n.seat==='string'?n.seat:n.id.match(/-(\d+[A-D])$/)?.[1]
   const seats=seat?[seat]:row?.seats.map(s=>s.seat)||[]
   const category=categories[index]
   const number=row?.id.match(/\d+/)?.[0]
   const item={...n,namespace,category,row,seat,seats,...extra}
   item.tokens=[n.id,n.title,n.kind,alias,category.title,row?.id,row?.title,row?.host,number&&'Row '+number,...seats].map(normalize)
   entries.set(n.id,item)
   category.members.push(item)
 }
 for(const n of Object.values(model.nodes)){
   const index=n.system?2:n.source==='fuselageStructure.xml'?6:5
   add(n,index,'engineering',n.route?'harness cable':n.id==='PDU'?'power distribution unit PDU':'')
 }
 for(const n of Object.values(model.systems.devices)){
   if(entries.has(n.id))continue
   add(n,['Network','Wi-Fi'].includes(n.kind)?4:3,'device',n.id.startsWith('IFE-')?'screen display seatback':n.kind)
 }
 for(const n of Object.values(model.air.units))add(n,1,'air',n.kind==='Seat vents'?'gasper vent':'')
 for(const n of Object.values(model.psu.rows))add(n,0,'psu','overhead assembly')
 for(const n of Object.values(model.psu.parts)){
   const index=n.kind==='Reading lights'?2:n.kind==='Crew communication'?7:8
   add(n,index,'fitting',index===2?'reading lamp':index===7?'flight attendant call button':'oxygen mask')
 }
 for(const [host,layers] of Object.entries(model.interior.modules)){
   for(const [part,p] of Object.entries(layers)){
     add({...p,host,title:p.name+' · '+model.nodes[host].title},5,'layer',part,{part})
   }
 }
 for(const group of categories)group.members.sort(order)
 const systems=Object.entries(functions).map(([key,[title,color,role]])=>({
   key,title,color,role,members:[...entries.values()].filter(n=>graph.membership.get(n.id)?.has(key))
 }))
 for(const n of entries.values()){
   n.systems=systems.filter(g=>g.members.includes(n))
   n.tokens.push(...n.systems.map(g=>normalize(g.title)))
 }
 const rows=categories[5].members.filter(n=>n.kind==='Seats')
 const assemblies=[
   categories[0],
   {title:'Seat rows',color:categories[5].color,members:rows},
   {title:'Cabin fittings',color:categories[5].color,members:categories[5].members.filter(n=>n.namespace==='engineering'&&n.kind!=='Seats')},
   categories[6]
 ]
 function children(group){
   if(group===assemblies[1]||group===categories[0]){
     return Array.from(new Set(group.members.map(n=>Number(n.row.id.match(/\d+/)[0]))))
       .sort((a,b)=>a-b).map(number=>({
         title:'Row '+number,color:group.color,
         members:group.members.filter(n=>Number(n.row.id.match(/\d+/)[0])===number)
       }))
   }
   if(!systems.includes(group))return []
   const kinds=new Map()
   for(const item of group.members){
     const title=item.namespace==='psu'?'Passenger service units':item.id.startsWith('IFE-')?'Seatback displays':item.id==='MEDIA'?'Media equipment':
       item.id.startsWith('CALL-')&&item.id!=='CALL-CTRL'?'Attendant call switches':
       item.id==='ATT'?'Attendant indication':item.id==='CALL-CTRL'?'Call controller':
       item.id==='RELEASE'?'Release signals':item.id.startsWith('MASK-')?'Passenger masks':
       item.id.startsWith('O2-')?'Oxygen sources':
       ({'Passenger power':'USB outlets',Lights:'Cabin lighting',Junctions:'Junction boxes',Wiring:'Wiring harnesses'})[item.kind]||item.kind
     if(!kinds.has(title))kinds.set(title,{title,color:group.color,members:[]})
     kinds.get(title).members.push(item)
   }
   return [...kinds.values()].sort(order)
 }
 function search(value){
   const query=normalize(value)
   const rank=n=>normalize(n.id)===query?0:normalize(n.seat)===query?1:n.seats.some(s=>normalize(s)===query)?2:n.tokens.some(s=>s.startsWith(query))?2:n.tokens.some(s=>s.includes(query))?3:4
   return [...entries.values()].filter(n=>rank(n)<4).sort((a,b)=>rank(a)-rank(b)||order(a,b))
 }
 return {categories,entries,search,systems,assemblies,children}
}
