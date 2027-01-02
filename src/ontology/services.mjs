import {media,source,sorted,evidence} from './index.mjs'
import {occurrence,feature,details,depiction} from './cabin.mjs'
import {functions} from '../systemGraph.mjs'
import {socket,screenTilt} from '../seatPath.mjs'

const lookup=(db,id)=>occurrence(db,id)
function addDevices(db,model,graph){
  const groups={'systems/devices':model.systems.devices,'air/units':model.air.units,
    'psu/parts':model.psu.parts,'psu/rows':model.psu.rows}
  for(const [path,items] of Object.entries(groups)){
    for(const [id,item] of sorted(items)){
      const proof=source(path+'/'+id)
      if(db.design==='RA-52-B'&&id==='IFE-7A')proof.override=evidence('src/configuration.mjs','revisedModel/display')
      const target=lookup(db,id)
      if(id!==item.id)throw Error('Mismatched ID '+id)
      if(item.existing){
        const existing=model.nodes[id]
        if(path!=='systems/devices'||!existing?.system||existing.route||
          item.kind!==(existing.kind==='Distribution'?'Distribution':'Lighting'))throw Error('Invalid alias '+id)
        db.record(path+'/'+id,[target],'alias','Electrical equipment already represented by nodes')
      }else{
        db.add('occurrence',id,item.title,{...item,frame:'deck XYZ',unit:'m',
          positionRole:item.center?'nominal center':graph.points.has(id)?'local attachment':'unknown',
          anchor:graph.points.get(id)},proof)
        db.record(path+'/'+id,[target])
        if(item.center||graph.points.has(id))db.link(target,'locatedIn',db.ref('deck','main'),proof)
      }
    }
  }
  for(const [id,[title,,role]] of sorted(functions)){
    db.add('system',id,title,{role},evidence('src/systemGraph.mjs','functions/'+id))
  }
  for(const [id,groups] of graph.membership){
    for(const group of groups)db.link(lookup(db,id),'belongsToSystem',db.ref('system',group),
      evidence('src/systemGraph.mjs','membership/'+id),{role:'display'})
  }
}
function electrical(db,model){
  const art=depiction('systems','equipment')
  for(const [id,item] of sorted(model.systems.devices)){
    const owner=lookup(db,id),proof=source('systems/devices/'+id)
    if(item.existing){
      details(db,owner,item.kind==='Lighting'&&id.startsWith('LT-')?{housing:1,lenses:2}:{housing:1,'top trim':1},depiction('viewer','build/system'))
      continue
    }
    if(item.host){
      const pair=item.host.slice(12)
      db.link(owner,'hostedByPair',lookup(db,item.host),proof)
      if(id.startsWith('SEB-')){
        if(id!=='SEB-'+pair)throw Error('Wrong seat box '+id)
        db.link(owner,'assignedTo',db.ref('pairPosition',pair),proof,{role:'host'})
        details(db,owner,{enclosure:1,'status strip':1,indicators:4,'vent slots':9,'side mounts':2},art)
        for(const medium of ['power','data']){
          feature(db,owner,'socket','input/'+medium,art,{local:socket('input',medium)})
          for(const [i,seat] of model.psu.rows['PSU-'+pair].seats.entries()){
            feature(db,owner,'socket',seat.seat+'/'+medium,art,{local:socket('output',medium,i?1:-1)})
          }
        }
      }else{
        const code=id.slice(4)
        if(!model.psu.rows['PSU-'+pair].seats.some(s=>s.seat===code))throw Error('Wrong seat '+id)
        db.link(owner,'assignedTo',db.ref('seatPosition',code),proof,{role:'host-backrest'})
        if(id.startsWith('IFE-')){
          details(db,owner,{face:1,bezel:1,housing:1,'rear plate':1},art)
          for(const medium of ['power','data'])feature(db,owner,'socket','input/'+medium,art,{local:socket('IFE',medium),screenTilt})
          const slot=db.resolve(item.host+'.carrier/screen slot/'+code,'feature').key
          db.link(slot,'associatedWith',owner,proof,{role:'display slot'})
        }else if(id.startsWith('USB-')){
          details(db,owner,{housing:1,receptacle:1,insert:1,indicator:1},art)
          feature(db,owner,'socket','input/power',art,{local:socket('USB','power')})
        }else throw Error('Unknown hosted equipment '+id)
      }
    }else{
      details(db,owner,{enclosure:1,'status strip':1,indicators:4,'face trim':1},art)
      if(id.startsWith('ZONE-'))db.link(owner,'assignedTo',db.ref('zone',id.slice(5)),proof,{role:'distribution'})
    }
  }
  for(const [host,modules] of sorted(model.interior.modules)){
    for(const [name,module] of sorted(modules)){
      for(const id of module.devices){
        if(model.systems.devices[id]?.host!==host)throw Error('Wrong module participant '+id)
        const role={frame:'frame-device',shell:'shell-device',carrier:'display-carrier',loom:'harness-participant'}[name]
        if(!role)throw Error('Unexpected device association '+name)
        db.link(db.ref('module',module.id),'associatedWith',lookup(db,id),source('interior/modules/'+host+'/'+name+'/devices'),{role})
      }
    }
  }
  for(const id of ['J-FL','J-FR','J-AL','J-AR']){
    db.link(lookup(db,id),'assignedTo',db.ref('zone',id.slice(2)),source('nodes/'+id+'/props/Branch'),{role:'lighting'})
  }
}
function air(db,model){
  const art=depiction('air','unit geometry')
  for(const [id,item] of sorted(model.air.units)){
    const owner=lookup(db,id),proof=source('air/units/'+id)
    if(item.pair)db.link(owner,'associatedPair',lookup(db,item.pair),proof)
    const shapes={
      'Seat vents':{bezel:1,ball:1,'grip ridges':16,nozzle:1,'rear socket':1},
      Diffusers:{housing:1,slots:3},'Return grilles':{housing:1,slats:7},
      'Row distribution':{plenum:1,cover:1,inlet:1,'outlet collars':2},
      'Air handling':id==='FAN'?{casing:1,'end rings':2}:{casing:1,bands:2,...(id==='FILTER'?{pleats:7}:{})},
      'Supply ducts':{body:1,collars:2},'Return ducts':{body:1,collars:2}
    }[item.kind]
    if(!shapes)throw Error('Unknown air geometry '+id)
    details(db,owner,shapes,art)
    if(item.kind==='Diffusers')db.link(owner,'serves',db.ref('deck','main'),proof,{role:'general cabin air'})
    if(item.kind==='Return grilles')db.link(owner,'associatedWith',db.resolve('main/wall'+Math.sign(item.center[1])+'/shell/lower recess/'+item.pair.slice(12),'feature').key,
      art,{role:'adjacent recess'})
  }
}
function overhead(db,model){
  const art=depiction('psu','pieces')
  for(const [id,row] of sorted(model.psu.rows)){
    const owner=lookup(db,id),proof=source('psu/rows/'+id)
    const pair=id.slice(4)
    if(row.box!=='BOX-'+pair||row.light!=='LT-'+pair.padStart(3,'0')||row.lid!=='DOOR-'+pair||row.source!=='O2-'+pair)
      throw Error('Invalid panel '+id)
    db.link(owner,'serves',lookup(db,row.host),proof,{role:'pair'})
    db.link(owner,'localPlenum',lookup(db,row.box),proof)
    db.link(owner,'lightingUnit',lookup(db,row.light),proof)
    db.link(lookup(db,row.light),'serves',db.ref('pairPosition',pair),proof,{role:'illumination'})
    details(db,owner,{face:1,bezel:1,recess:1,'corner fasteners':4,'side rails':2,'rail blocks':6,ribs:3,slots:7},art)
    for(const terminal of ['lamp','call','lid'])feature(db,owner,'terminal',terminal,art)
    for(const [part,shapes] of [[row.lid,{cover:1,lip:1,latch:1,hinges:2,'release contact':1}],
      [row.source,{cylinder:1,bands:2,supports:2}]]){
      if(model.psu.parts[part]?.row!==id)throw Error('Wrong panel owner '+part)
      db.link(lookup(db,part),'partOf',owner,proof)
      details(db,lookup(db,part),shapes,art)
    }
    for(const seat of row.seats){
      const address=db.ref('seatPosition',seat.seat)
      db.link(owner,'serves',address,proof,{role:'passenger services'})
      for(const [slot,shapes] of Object.entries({
        lamp:{bezel:1,optic:1,lens:1,housing:1,contact:1},
        call:{bezel:1,button:1,pictogram:1,indicator:1,housing:1,contact:1},
        mask:{inlet:1,cup:1,rim:1,strap:1,bag:1,cords:2},vent:null
      })){
        const part=seat[slot],target=lookup(db,part)
        if(slot==='vent'){
          if(part!=='VENT-'+seat.seat||model.air.units[part].pair!==row.host)throw Error('Wrong vent '+part)
          db.link(target,'fittedInPanel',owner,proof)
        }else{
          const fitting=model.psu.parts[part]
          if(fitting?.row!==id||fitting.seat!==seat.seat)throw Error('Wrong fitting '+part)
          db.link(target,'partOf',owner,proof)
          details(db,target,shapes,art)
        }
        db.link(target,'serves',address,proof,{role:slot})
        db.link(target,'assignedTo',address,proof,{role:slot})
      }
    }
  }
}
function endpoint(db,edge,side,proof){
  const id=edge[side],owner=lookup(db,id)
  const input=side==='target',direction=input?'in':'out'
  const slot=input?'input':edge.target.slice(4)
  const socketId=id+'/socket/'+slot+'/'+edge.medium
  const physical=db.resolve(socketId,'feature').key
  const point=edge.boundary===id?null:edge.points?.[input?edge.points.length-1:0]
  const port=db.add('interface',edge.id+'/'+direction,id+' '+edge.medium+' '+direction,
    {owner,medium:edge.medium,direction,slot:edge.id,socket:physical,anchor:point,frame:'deck XYZ',unit:'m',
      anchorKind:!point?'unknown':physical?'local socket':edge.service?'attachment':'schematic center'},proof,
    [id,edge.medium,direction,edge.id])
  db.link(owner,'hasInterface',port,proof)
  if(physical)db.link(port,'usesSocket',physical,depiction('systems','socket/'+slot))
  return port
}
function transfers(db,model,graph){
  const origins={systems:'systems/links',air:'air/ducts',psu:'psu/links'}
  const counters={systems:0,air:0,psu:0}
  for(const edge of graph.edges){
    const {source:a,target:b,medium,id,origin,system}=edge
    const locator=origins[origin]+'/'+counters[origin]++
    const proof=source(locator)
    if(db.design==='RA-52-B'&&edge.interface==='Shielded data harness')
      proof.override=evidence('src/configuration.mjs','revisedModel/links/'+id)
    const start=lookup(db,a),end=lookup(db,b)
    const sourceItem=graph.nodes[a],targetItem=graph.nodes[b]
    const original=origin==='air'?model.air.ducts[counters[origin]-1]:model[origin].links[counters[origin]-1]
    if(!original||original.source!==a||original.target!==b||(original.medium||original.circuit)!==medium)
      throw Error('Transfer direction disagrees with source '+id)
    if(!sourceItem||!targetItem)throw Error('Unknown transfer endpoint '+id)
    if(medium==='data'&&b.startsWith('USB-'))throw Error('USB data path '+id)
    if(medium==='power'&&['IFE-','USB-'].some(prefix=>b.startsWith(prefix))&&sourceItem.host!==targetItem.host)
      throw Error('Wrong seat feed '+id)
    if(medium==='data'&&b.startsWith('IFE-')&&sourceItem.host!==targetItem.host)throw Error('Wrong data feed '+id)
    if(edge.route&&edge.route.some(p=>p.length!==3||p.some(v=>!Number.isFinite(v))))throw Error('Invalid route '+id)
    if(edge.route&&origin==='air'&&[a,b].some((key,i)=>graph.nodes[key].center.some((v,j)=>v!==edge.route[i?edge.route.length-1:0][j])))
      throw Error('Reversed duct '+id)
    if(medium==='houses'){
      if(model.psu.parts[b]?.row!==model.psu.parts[a]?.row||!b.startsWith('MASK-')||!a.startsWith('DOOR-'))
        throw Error('Invalid storage '+id)
      db.record(locator,[db.link(end,'storedBehind',start,proof)])
      continue
    }
    if(!Object.hasOwn(media,medium))throw Error('Invalid transfer '+id)
    const transfer=db.add('connection',id,a+' → '+b,{source:a,target:b,medium,origin,interface:edge.interface,
      boundary:edge.boundary,provenance:edge.provenance,carrier:edge.cable,radius:edge.radius},proof)
    const art=depiction('diagram','drawDiagram/'+id)
    const representation=db.add('representation','diagram/'+id,'Diagram connection',{medium,selectionFallback:transfer},art)
    db.link(representation,'depicts',transfer,art)
    const output=endpoint(db,edge,'source',proof),input=endpoint(db,edge,'target',proof)
    const starts=db.link(transfer,'startsAt',output,proof)
    const ends=db.link(transfer,'endsAt',input,proof)
    const projected=db.link(start,media[medium][0],end,evidence('src/systemGraph.mjs','edges/'+id,'derived'),
      {connection:transfer},[starts,ends])
    if(edge.cable){
      const carrier=lookup(db,edge.cable)
      const references=model.edges.filter(e=>e.kind==='Feeds'&&(e.a===edge.cable||e.b===edge.cable))
      if(references.length!==2||!references.some(e=>e.a===a&&e.b===edge.cable)||!references.some(e=>e.a===edge.cable&&e.b===b))
        throw Error('Unmatched cable '+id)
      db.link(transfer,'carriedBy',carrier,proof)
    }
    for(const group of [system,edge.secondary].filter(Boolean)){
      for(const subject of [start,end,transfer,...(edge.cable?[lookup(db,edge.cable)]:[])]){
        db.link(subject,'belongsToSystem',db.ref('system',group),proof,{medium,role:group===system?'primary':'secondary'})
      }
    }
    const requirement=db.ref('requirement',b+'/'+medium)
    if(db.entity(requirement))db.link(requirement,'boundTo',input,proof,{medium},[ends])
    db.record(locator,[transfer,output,input,projected],edge.boundary||!edge.points?'partial':'resolved',edge.provenance)
  }
}
export function services(db,model,graph){
  addDevices(db,model,graph)
  electrical(db,model)
  air(db,model)
  overhead(db,model)
  // Function needs persist when the supplying link is absent.
  for(const [id] of sorted(model.systems.devices)){
    const role=id.startsWith('IFE-')?'local-content-display':id.startsWith('USB-')?'charging':
      id.startsWith('AP-')?'local wireless access':null
    if(!role)continue
    const owner=lookup(db,id)
    const basis=source('systems/devices/'+id+'/role',{rule:'RA-52 device service policy v1',
      ...(db.design==='RA-52-B'&&id==='IFE-7A'?{inherits:'RA-52-A',override:evidence('src/configuration.mjs','revisedModel/display')}:{})})
    const fn=db.add('function',id+'/'+role,role,{condition:'all'},basis)
    db.link(fn,'functionOf',owner,basis)
    for(const medium of role==='charging'?['power']:['power','data']){
      const slot=db.add('requirement',id+'/'+medium,'Required '+medium,{medium,owner},basis)
      db.link(fn,'requiresService',slot,basis,{medium})
    }
  }
  transfers(db,model,graph)
}
