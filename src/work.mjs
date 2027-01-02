import {railIDs,railFor} from './seatRails.mjs'
import {indexById,validateWork} from './identity.mjs'

export function workPlan(model,index,configuration='RA-52-A'){
  const tasks = Object.values(model.manufacturing.tasks)
  const edges = [...model.manufacturing.precedence]
  const scope = new Map()
  const materials = new Map()
  const locations = new Map()
  const packages = new Map()
  const byLink=[...index.links.values()]
  function include(id,ids){
    scope.set(id,new Set(ids))
  }
  for(const link of index.links.values()){
    if(!link.cable || model.nodes[link.target]?.kind!=='Lights') continue
    const ids = [...model.manufacturing.plans[link.target],'site:'+link.source,'mount:'+link.source]
    include(link.target,ids)
    include(link.cable,ids)
    const box=scope.get(link.source)||new Set()
    include(link.source,[...box,...ids])
    materials.set('join:'+link.cable,'kit:'+link.cable)
  }
  function add(id,title,parts,before,why){
    tasks.push({id,title,parts,source:'RA-52 installation assumption'})
    for(const parent of before) edges.push({before:parent,after:id,basis:'Installation',why})
    return id
  }
  function assign(ids,position,system,subject){
    for(const id of ids){
      if(locations.has(id))throw Error('Duplicate assignment '+id)
      locations.set(id,{...position,system,subject})
    }
  }
  for(const rail of railIDs){
    const install=add('install:'+rail,'Install '+model.nodes[rail].title.replace('Seat','seat')+' and extensions',[rail],[])
    assign([install],{row:null,side:'Shared',zone:'Shared'},'Seats',rail)
    include(rail,[install])
  }
  for(const unit of Object.values(model.psu.rows)){
    const {host,light,seats}=unit
    const row=Number(unit.id.slice(4,-1)),side=unit.id.at(-1)
    const position={row,side,zone:(row<=7?'Forward':'Aft')+' '+(side==='L'?'left':'right')}
    const wire='W-'+light
    const lighting=model.manufacturing.plans[light]
    assign(lighting,position,'Lighting',wire)
    const pair=Object.values(model.systems.devices).filter(n=>n.host===host)
    const seatTasks=[]
    const supports=seats.map(s=>'install:'+railFor(s.seat))
    const mount=add('mount:'+host,'Mount seat pair',[host],supports,
      'Both seat rail lines must be installed before mounting the four feet.')
    seatTasks.push(mount)
    assign([mount],position,'Seats',host)
    for(const type of ['power','data']){
      const feed=byLink.find(e=>e.medium===type&&pair.some(n=>n.id===e.target&&n.id.startsWith('SEB-')))
      const loads=pair.filter(n=>byLink.some(e=>e.source===feed.target&&e.target===n.id&&e.medium===type))
      const parts=[host,feed.target,...loads.map(n=>n.id)]
      const connection=add('connect:'+feed.id,'Connect '+type+' harness',parts,[mount],'The seat must be secured before attaching the harness.')
      const check=add('check:'+feed.id,'Check '+type+' connection',parts,[connection],'Check the installed interface after termination.')
      materials.set(connection,'lead:'+feed.id)
      const work=[connection,check]
      if(configuration==='RA-52-B'&&host==='mainDeck_row7L'&&type==='data'){
        const shield=add('shield:'+feed.id,'Verify shield termination',parts,[connection],'Revision B requires a shield continuity check after termination.')
        const gate=edges.find(e=>e.before===connection&&e.after===check)
        Object.assign(gate,{before:shield,basis:'Revision B',why:'Confirm shield continuity before accepting the network check.'})
        work.push(shield)
        materials.set(connection,'shielded:'+feed.id)
      }
      seatTasks.push(...work)
      assign(work,position,type==='power'?'Electrical':'Entertainment',feed.target)
      include(feed.id,[mount,...work])
      for(const target of loads){
        const link=byLink.find(e=>e.source===feed.target&&e.target===target.id&&e.medium===type)
        include(link.id,[mount,...work])
      }
    }
    include(host,seatTasks)
    for(const device of pair)include(device.id,seatTasks.filter(id=>id===mount||tasks.find(t=>t.id===id).parts.includes(device.id)))
    const service=[]
    const support=add('support:'+unit.id,'Fit service panel',[unit.box],[])
    service.push(support)
    assign([support],position,'Passenger services',unit.box)
    const fittings=[
      ['supply','Attach supply duct',[unit.box,...seats.map(s=>s.vent)],'Environmental'],
      ['return','Fit return grille',['GR-'+unit.id.slice(4)],'Environmental'],
      ['call','Connect call switches',seats.map(s=>s.call),'Communication'],
      ['oxygen','Fit source and mask hoses',[unit.source,...seats.map(s=>s.mask)],'Oxygen'],
      ['release','Check compartment release',[unit.lid],'Oxygen']
    ]
    for(const [type,title,parts,system] of fittings){
      const before=type==='return'?[]:type==='release'?['oxygen:'+unit.id]:[support]
      const task=add(type+':'+unit.id,title,parts,before,type==='release'?'Verify the release with the hoses installed.':'The panel supports the fitting and its connections.')
      service.push(task)
      assign([task],position,system,parts[0])
      for(const id of parts)include(id,[...before,task])
      for(const edge of byLink.filter(e=>e.medium===type&&parts.includes(type==='call'||type==='return'?e.source:e.target))){
        include(edge.id,[...before,task])
      }
    }
    for(const seat of seats)include(seat.lamp,scope.get(light))
    include(unit.id,service)
    packages.set(unit.id,{...position,host,wire,unit:unit.id,ids:[...lighting,...seatTasks,...service]})
  }
  // Shared distribution work belongs to the cabin once, outside the row totals.
  for(const task of Object.values(model.manufacturing.tasks)){
    if(locations.has(task.id))continue
    const subject=task.id.slice(task.id.indexOf(':')+1)
    assign([task.id],{row:null,side:'Shared',zone:'Shared'},'Electrical',subject)
    include(subject,[...(scope.get(subject)||[]),task.id])
  }
  const byId=indexById(tasks)
  const prerequisites=validateWork(byId,edges,index.parts)
  const applicable=new Set(locations.keys())
  function affected(id){
    const result=new Set()
    const pending=[id]
    while(pending.length){
      const next=pending.pop()
      for(const e of edges) if(e.before===next&&!result.has(e.after)){
        result.add(e.after)
        pending.push(e.after)
      }
    }
    return [...result]
  }
  return {tasks:byId,scope,materials,prerequisites,applicable,affected,locations,packages,configuration}
}

export function evaluate(plan,records,asOf){
  const results=new Map()
  for(const id of plan.applicable){
    const fact=records.get(id)
    const gates=[]
    for(const edge of plan.prerequisites.get(id)){
      const state=records.get(edge.before)?.status
      gates.push({id:edge.before,reason:edge.why,met:state===undefined?null:state==='accepted'})
    }
    const material=plan.materials.get(id)
    if(material){
      const supply=records.get(material)
      gates.push({id:material,reason:'Material must be received',met:supply?supply.status==='received':null})
    }
    const finding=records.get('finding:'+id)
    if(finding) gates.push({id:finding.id,reason:'Passing reinspection required',met:finding.status==='passed'})
    const state=!fact?'Unknown':fact.status==='accepted'?'Accepted':fact.status==='active'?'Active':
      gates.some(g=>g.met===false)?'Blocked':gates.some(g=>g.met===null)?'Unknown':'Ready'
    const end=fact?.finished||asOf
    const late=fact?.due?Math.max(0,Math.floor((Date.parse(end)-Date.parse(fact.due))/60000)):null
    results.set(id,{id,state,gates,fact,late,finding,material})
  }
  return results
}
