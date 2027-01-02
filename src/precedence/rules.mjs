import {seatSupport} from './support.mjs'
import {bindings} from './bindings.mjs'

function electrical(ctx,item){
  const {links,entity}=ctx
  const {action,single,propose,gap}=ctx.scope(item)
  const k=item.key
  function fixture(term,kind,...operations){
    const fitting=single(links(k,term).filter(n=>entity(n.target).properties.kind===kind),kind)
    if(!fitting)return [undefined]
    const owner=single(links(fitting.target,'fixtureFor').filter(n=>n.target===k),'fixture owner')
    return [fitting,owner,...operations.map(op=>op&&single(links(op.target,'usesFixture')
      .filter(n=>n.target===fitting.target),kind+' for '+op.id,op.id))]
  }
  if(links(k,'actedOnBy').some(t=>t.id==='site:'+item.id)){
    const site=action(k,'site'),mount=action(k,'mount')
    propose('F1',site,mount,'Check the equipment position before fitting it to its cradle.',
      fixture('mountedOn','Mounting cradle',site,mount))
  }
  if(!links(k,'actedOnBy').some(t=>t.id==='route:'+item.id))return
  const carrier=single(links(k,'carriesConnection'),'carried transfer')
  if(!carrier)return
  const [access,route,retain,join,inspect,close]=['access','route','retain','join','inspect','close'].map(v=>action(k,v))
  const cover=(...ops)=>fixture('coveredBy','Hinged cover',...ops)
  const saddle=(...ops)=>fixture('retainedBy','Harness saddle',...ops)
  propose('W1',access,route,'Check local access before routing this harness.',[carrier,...cover(access,route)])
  propose('W2',route,retain,'Route the cable before securing it in its saddle.',[carrier,...saddle(route,retain)])
  propose('W3',retain,join,'Secure the cable so the connectors do not carry its weight.',[carrier,...saddle(retain,join)])
  const endpoints=[]
  for(const [term,relation] of [['startsAt','hasSourceEquipment'],['endsAt','targetEndOf']]){
    const port=single(links(carrier.target,term),term,join?.id)
    if(!port)continue
    const owner=entity(port.target).properties.owner
    const end=single(links(k,relation).filter(n=>n.target===owner),relation,join?.id)
    if(!end)continue
    const member=op=>op&&single(links(op.target,'actsOn').filter(n=>n.target===owner),'endpoint '+end.id,op.id)
    const association=member(join)
    propose('W4',action(owner,'mount'),join,'Mount '+end.id+' before connecting this end of the harness.',
      [carrier,port,end,association])
    endpoints.push(port,end,association,member(inspect))
  }
  if(endpoints.length===8)propose('W5',join,inspect,'Connect both endpoints before inspecting the exposed run.',[carrier,...endpoints])
  else gap('Incomplete cable endpoints',inspect?.id)
  propose('W6',inspect,close,'Inspect this span while its local cover is open.',[carrier,...cover(inspect,close)])
}
export function derive(db){
  const ctx=bindings(db)
  for(const item of ctx.items)if(item.type==='occurrence'){
    electrical(ctx,item)
    if(item.properties.kind==='Seats')seatSupport(ctx,item)
    if(item.id.startsWith('SEB-'))seat(ctx,item)
    if(item.id.startsWith('PSU-'))panel(ctx,item)
  }
  return ctx.finish()
}


function seat(ctx,box){
  const {links,entity}=ctx
  const {single,action,propose,gap}=ctx.scope(box)
  const host=single(links(box.key,'hostedByPair'),'seat host')
  if(!host||host.id!==box.properties.host)return gap('Unverified seat pair')
  const mount=action(host.target,'mount')
  for(const [medium,label] of [['power','poweredFrom'],['data','receivesContentFrom']]){
    const incoming=single(links(box.key,label),medium+' supply')
    if(!incoming)continue
    const feed=entity(ctx.connection(incoming))
    if(feed.properties.medium!==medium||feed.properties.target!==box.id||feed.properties.source!==incoming.id){
      gap('Mismatched '+medium+' feed')
      continue
    }
    const connect=action(box.key,'connect',feed.id),check=action(box.key,'check',feed.id)
    const seatBinding=op=>op&&single(links(op.target,'actsOn').filter(a=>a.target===host.target),'seat for '+op.id,op.id)
    const facts=[host,incoming,seatBinding(connect)]
    propose('S1',mount,connect,'Secure the seat pair before attaching its '+medium+' harness.',facts)
    const shielded=feed.properties.interface==='Shielded data harness'
    const revised=links(box.key,'sendsContentTo').filter(n=>entity(ctx.connection(n)).properties.interface==='Shielded data harness')
    const checks=[...facts,seatBinding(check)]
    if(medium==='data'&&(shielded||revised.length)){
      if(!shielded||box.design!=='RA-52-B'||revised.length!==1){
        gap('Incomplete shielded data configuration',check?.id)
        continue
      }
      const shield=action(box.key,'shield',feed.id)
      if(!shield){gap('Shield verification missing',check?.id);continue}
      const shieldFacts=[...checks,seatBinding(shield),...revised]
      propose('S3',connect,shield,'Connect the shielded feed before testing termination.',shieldFacts)
      propose('S3',shield,check,'Verify shield continuity before checking the data connection.',shieldFacts)
    }else propose('S2',connect,check,'Connect this '+medium+' feed before checking it.',checks)
  }
}

function panel(ctx,unit){
  const {links}=ctx
  const {single,action,propose}=ctx.scope(unit)
  const {seats,box,source,lid}=unit.properties
  const named=(key,term,id)=>single(links(key,term).filter(n=>n.id===id),term+' '+id)
  const plenum=named(unit.key,'localPlenum',box)
  if(!plenum)return
  const support=action(plenum.target,'support',unit.id)
  const supply=action(plenum.target,'supply',unit.id)
  const tank=named(unit.key,'hasPart',source)
  const door=named(unit.key,'hasPart',lid)
  const oxygen=tank&&action(tank.target,'oxygen',unit.id)
  const release=door&&action(door.target,'release',unit.id)
  const vents=[],calls=[],masks=[],storage=[]
  let call
  for(const seat of seats){
    const vent=named(unit.key,'panelFitting',seat.vent)
    vents.push(vent,named(plenum.target,'suppliesAirTo',seat.vent),supply&&named(supply.target,'actsOn',seat.vent))
    const button=named(unit.key,'hasPart',seat.call)
    call??=button&&action(button.target,'call',unit.id)
    calls.push(button,button&&named(button.target,'signalsCallTo','CALL-CTRL'),call&&named(call.target,'actsOn',seat.call))
    const mask=named(unit.key,'hasPart',seat.mask)
    masks.push(mask,tank&&named(tank.target,'suppliesOxygenTo',seat.mask),oxygen&&named(oxygen.target,'actsOn',seat.mask))
    storage.push(mask&&named(mask.target,'storedBehind',lid))
  }
  if(seats.length!==2||seats[0].seat===seats[1].seat)return ctx.scope(unit).gap('Incomplete panel')
  propose('P1',support,supply,'Fit the panel before attaching supply to its plenum and vents.',[plenum,...vents])
  propose('P2',support,call,'Fit the panel that holds both call switches.',[plenum,...calls])
  propose('P3',support,oxygen,'Fit the panel that houses the source and both masks.',[plenum,tank,...masks])
  const command=door&&named(door.target,'receivesReleaseFrom','RELEASE')
  if(storage.every(Boolean))for(const stored of storage){
    propose('P4',oxygen,release,'Fit both mask hoses before checking their shared compartment release.',
      [tank,door,command,...masks,stored])
  }
}
