import {footBinding,railFor,spans} from '../seatRails.mjs'
import {evidence,source,sorted} from './index.mjs'

const mapping={
  'Instance of':['instanceOf','definition','deckElementUID'],
  'Opens at':['opensAt','opening','opening/cutOutUID'],
  Profile:['usesProfile','profile','framePosition/structuralElementUID'],
  'Frame reference':['referencesFrame','occurrence','frameUID'],
  'Crossbeam reference':['referencesCrossbeam','occurrence','crossBeamUID'],
  'Rail boundary':['boundedByRail','occurrence','longFloorBeam'],
  'Aligned passage':['alignedWithPassage','occurrence','same side, |ΔX| < 0.01 m'],
  'Across aisle':['acrossAisleFrom','occurrence','equal X, opposite side'],
  'Next row':['nextAft','occurrence','same Y, 0 < ΔX < 1.3 m'],
  'Rail below':['railBelow','occurrence','inside X span, |ΔY| < 0.51 m'],
  'Adjacent passage':['adjacentPassage','occurrence','same side, |ΔX| < 0.66 m'],
  'Above row':['abovePair','occurrence','lighting.py'],
  Feeds:['sourceEndOf','occurrence','lighting.py']
}
const definitionType=id=>id==='ZFrame'?'profile':id.startsWith('Fuselage_')?'opening':'definition'
export const occurrence=(db,id)=>db.ref('occurrence',id)
export function depiction(file,locator){
  return evidence('src/'+file+'.js',locator,'depiction',{limit:'Illustrative geometry only'})
}
export function feature(db,parent,role,slot,proof,properties={}){
  const id=db.entity(parent).id+'/'+role+'/'+slot
  const target=db.add('feature',id,role,{slot,...properties},proof,[parent,role,String(slot)])
  db.link(target,'featureOf',parent,proof)
  return target
}
export function details(db,parent,roles,proof,slot='common'){
  for(const [role,count] of Object.entries(roles))feature(db,parent,role,slot,proof,{count})
}
function properties(item){
  const {pos,size,placementOrigin,props,route}=item
  const values={...item,frame:'deck XYZ',unit:'m',positionRole:route?'route bounds':'footprint base',
    bounds:pos.map((v,i)=>i===2?[v,v+size[i]]:[v-size[i]/2,v+size[i]/2])}
  if(placementOrigin)values.placementOrigin=placementOrigin
  if(props.Mass)values.massKg=parseFloat(props.Mass)
  if(props.Yaw)values.yawDegrees=parseFloat(props.Yaw)
  if(props.Seats)values.seatCount=Number(props.Seats)
  if(props.Capacity)values.capacity=Number(props.Capacity)
  if(route){
    values.displayLengthM=parseFloat(props.Route)
    values.polylineLengthM=route.slice(1).reduce((sum,p,i)=>sum+Math.hypot(...p.map((v,j)=>v-route[i][j])),0)
    values.cutLength='unknown'
  }
  return values
}
function xml(model,id,item,field='@uID'){
  return evidence('data/cpacs/'+item.source,id+'/'+field,'CPACS',{hash:model.sha256[item.source]})
}
export function cabin(db,model){
  const deck=db.add('deck','main','Main deck',{origin:model.origin,axes:model.coordinates,viewerAxes:'XZY'},
    xml(model,'mainDeck',{source:'fuselageDecks.xml'},'transformation/translation'))
  for(const [id,item] of sorted(model.definitions)){
    const target=db.add(definitionType(id),id,item.name,item,xml(model,id,item))
    db.record('definitions/'+id,[target])
  }
  for(const [id,item] of sorted(model.nodes)){
    const proof=source('nodes/'+id,{builder:item.system?'model/lighting.py':'model/model.py',
      reference:item.system?undefined:xml(model,id,item),limit:'Placement and dimensions follow the model builder'})
    const device=model.systems.devices[id]
    const propertiesBySource=properties(item)
    if(device?.existing){
      propertiesBySource.device=device
      propertiesBySource.center=device.center
      propertiesBySource.role=device.role
      proof.alias=source('systems/devices/'+id)
    }
    const node=db.add('occurrence',id,item.title,propertiesBySource,proof)
    db.record('nodes/'+id,[node])
    if(item.kind!=='Seats')db.link(node,'locatedIn',deck,proof)
    const art=depiction('viewer','build/'+item.kind)
    if(!['Seats','Doors','Passages','Frames','Crossbeams','Rails','Floor panels','Galleys','Lavatories','Lighting','Distribution','Lights','Junctions','Wiring'].includes(item.kind))
      throw Error('Unclassified model geometry '+id)
    if(['Rails','Floor panels','Crossbeams'].includes(item.kind))feature(db,node,'structural profile','body',art)
    if(item.kind==='Rails'){
      for(const [slot,extent] of Object.entries(spans(item)))if(slot!=='source'){
        feature(db,node,'demo rail extension',slot,evidence('src/seatRails.mjs','spans/'+slot),
          {extent,unit:'m',frame:'deck X',role:'RA-52 demo continuation'})
      }
    }
    if(item.route)feature(db,node,'cable depiction','body',art,{segments:item.route.length-1})
    if(item.kind==='Doors')details(db,node,{surround:1,leaf:1,viewport:1,glazing:1,handle:1,'edge fittings':2},art)
    if(item.kind==='Passages')feature(db,node,'passage overlay','floor',art)
    if(item.kind==='Frames')feature(db,node,'frame profile','ring',art,{facets:30})
    if(['Galleys','Lavatories'].includes(item.kind)){
      details(db,node,{body:1,plinth:1,'lateral panels':2,trim:2,'recessed pulls':2,'top cap':1},art)
      if(item.kind==='Lavatories')details(db,node,{front:1,seam:1,handle:1,indicator:1},art)
      else for(let column=0;column<Math.round(item.size[1]/.48);column++){
        const face=feature(db,node,'galley column',column,art)
        details(db,face,{'lower face':1,rails:3,pull:1,marker:1,ledge:1,'upper panel':2,handles:2,inserts:2},art)
      }
    }
  }
  const slots=new Map()
  for(const [i,edge] of model.edges.entries()){
    const {a,b,kind,reverse}=edge
    const [name,type,field]=mapping[kind]
    const ordinal=(slots.get(a+kind)||0)+1
    slots.set(a+kind,ordinal)
    const left=model.nodes[a],right=model.nodes[b]
    if(edge.evidence==='Spatial'){
      const [x,y]=left.pos,[X,Y]=right.pos
      const valid={
        'Aligned passage':left.kind==='Doors'&&right.kind==='Passages'&&Math.abs(x-X)<.01&&y*Y>0,
        'Across aisle':left.kind==='Seats'&&right.kind==='Seats'&&x===X&&y*Y<0,
        'Next row':left.kind==='Seats'&&right.kind==='Seats'&&y===Y&&X-x>0&&X-x<1.3,
        'Rail below':left.kind==='Seats'&&right.kind==='Rails'&&Math.abs(X-x)<right.size[0]/2&&Math.abs(Y-y)<.51,
        'Adjacent passage':left.kind==='Seats'&&right.kind==='Passages'&&y*Y>0&&Math.abs(x-X)<.66
      }
      if(!valid[kind])throw Error('Invalid spatial relation '+kind+' '+a+' '+b)
    }
    const term=kind==='Feeds'&&model.nodes[a].route?'targetEndOf':name
    const sourceField=kind==='Rail boundary'?field+ordinal+'UID':field
    const proof=source('edges/'+i,{origin:edge.evidence==='Synthetic'?'authored':edge.evidence,builder:edge.evidence==='Synthetic'?'model/lighting.py':'model/model.py',original:{kind,reverse},
      reference:edge.evidence==='CPACS'?xml(model,a,model.nodes[a],sourceField):undefined,
      rule:edge.evidence==='Spatial'?field:undefined,
      inputs:edge.evidence==='Spatial'?[a,b].map(id=>'/nodes/'+id+'/pos'):undefined})
    const claim=db.link(occurrence(db,a),term,db.ref(type,b),proof,
      ['Rail boundary','Crossbeam reference'].includes(kind)?{ordinal}:{})
    db.record('edges/'+i,[claim])
  }
  const zones=new Set()
  for(const [id,row] of sorted(model.psu.rows)){
    const pair=id.slice(4),number=pair.slice(0,-1),side=pair.at(-1)
    const proof=source('psu/rows/'+id)
    const host=occurrence(db,row.host),zone=(Number(number)<=7?'F':'A')+side
    if(row.host!=='mainDeck_row'+pair||model.nodes[row.host].kind!=='Seats'||row.seats.length!==2)
      throw Error('Wrong pair '+id)
    if(!zones.has(zone)){
      zones.add(zone)
      const area=db.add('zone',zone,'Zone '+zone,{side},proof)
      db.link(area,'locatedIn',deck,proof)
    }
    const rowKey=db.ref('row',number)
    if(!db.entity(rowKey)){
      db.add('row',number,'Row '+number,{number:Number(number)},proof)
      db.link(rowKey,'locatedIn',deck,proof)
    }
    const position=db.add('pairPosition',pair,'Pair '+pair,{side},proof)
    db.link(position,'locatedIn',rowKey,proof)
    db.link(position,'assignedTo',db.ref('zone',zone),proof,{role:'distribution'})
    db.link(host,'occupiesPair',position,proof)
    db.link(host,'assignedTo',db.ref('zone',zone),proof,{role:'distribution'})
    db.link(host,'locatedIn',position,proof)
    for(const [i,seat] of row.seats.entries()){
      const code=seat.seat
      if(code!==number+(side==='L'?'AB':'CD')[i])throw Error('Wrong seat '+code)
      const address=db.add('seatPosition',code,'Seat '+code,{offsetY:i?.25:-.25,
        position:'AD'.includes(code.at(-1))?'outboard':'aisle'},proof)
      db.link(address,'locatedIn',position,proof)
    }
    seats(db,model,row)
  }
  surfaces(db,model,deck)
}
function seats(db,model,row){
  const modules=model.interior.modules[row.host]
  const host=occurrence(db,row.host)
  const art=depiction('interior','makePair')
  const roles={
    frame:{'pan support':1,'track depiction':1,braces:2,'upper attachments':2},
    trim:{'pan cushion':1,'back cushion':1,headrest:1,bolsters:2,piping:1,seams:1,inserts:1},
    belt:{webbing:2,buckle:1,tongue:1,finish:1},
    shell:{'back shell':1,surround:1,'carrier recess':1,'equipment opening':1},
    carrier:{backplate:1,'corner fasteners':4,'mounting face':1},
    loom:{collars:1,retention:1,risers:1}
  }
  for(const [name,module] of sorted(modules)){
    if(!['frame','arms','belt','shell','tray','trim','carrier','loom'].includes(name))throw Error('Unknown seat module '+name)
    const proof=source('interior/modules/'+row.host+'/'+name)
    const parent=db.add('module',module.id,module.name,module,proof)
    const rep=db.add('representation',module.id+'/seat','Seat geometry',{layer:name,host:row.host,
      selectionFallback:host,views:['walk','cutaway','exploded'],fixedLayer:name==='tray'?'pocket':undefined},art)
    db.link(rep,'depicts',parent,art)
    db.link(parent,'partOf',host,proof)
    db.record(proof.locator.slice(1),[parent])
    if(name==='frame')details(db,parent,{'cross tube':2,'channel back':1,flanges:2},art)
    if(name==='loom')details(db,parent,{'channel inner cover':1,fasteners:2},art)
    for(const seat of row.seats){
      const code=seat.seat,address=db.ref('seatPosition',code)
      if(roles[name])details(db,parent,roles[name],art,code)
      if(name==='frame')for(const end of ['front','aft']){
        const rail=railFor(code)
        const binding=footBinding(model.nodes[row.host],code,end,model.nodes[rail])
        const proof=evidence('src/seatRails.mjs','footBinding/'+binding.interface,'authored',{
          rule:'RA-52 rail fit v1',inputs:['/nodes/'+row.host+'/pos','/nodes/'+rail+'/pos','/nodes/'+rail+'/size'],
          span:binding.span,geometry:'src/interior.js makePair'})
        const foot=feature(db,parent,'foot',code+'-'+end,art,{attachment:binding.interface,anchor:binding.point,
          frame:'deck XYZ',unit:'m',role:binding.span==='source'?'Demo fitting on source rail':'Demo fitting on '+binding.span+' extension'})
        const section=binding.span==='source'?'structural profile/body':'demo rail extension/'+binding.span
        db.link(foot,'seatedIn',db.resolve(rail+'/'+section,'feature').key,proof,binding)
        db.link(foot,'mountedOn',occurrence(db,rail),proof,binding)
        db.link(foot,'assignedTo',address,art,{role:end})
        details(db,foot,{pad:1,plate:1,leg:1},art)
      }
      if(name==='tray'){
        const leaf=feature(db,parent,'tray leaf',code,art,{moving:true})
        const hinge=feature(db,parent,'hinge',code,art,{count:2})
        db.link(leaf,'hingedTo',hinge,art)
        details(db,parent,{insert:1,latch:1},art,code)
        feature(db,parent,'literature pocket',code,art,{moving:false})
      }
      if(name==='carrier')feature(db,parent,'screen slot',code,art)
      if(name==='arms'){
        const arm=feature(db,parent,'armrest',code,art)
        db.link(arm,'serves',address,art,{role:'outer'})
        details(db,arm,{post:1,pivot:1,pad:1,cap:1,trim:1},art)
      }
    }
    if(name==='arms'){
      const center=feature(db,parent,'armrest','center',art)
      details(db,center,{post:1,pivot:1,pad:1,cap:1,trim:1},art)
      for(const seat of row.seats)db.link(center,'serves',db.ref('seatPosition',seat.seat),art,{role:'shared'})
    }
  }
}
function surfaces(db,model,deck){
  const nodes=Object.values(model.nodes)
  const art=depiction('interior','interior')
  const rows=nodes.filter(n=>n.kind==='Seats'&&n.pos[1]<0).sort((a,b)=>a.pos[0]-b.pos[0])
  const groups=['carpet','ends','wall-1','wall1','roof-1','roof1','bins-1','bins1']
  const surfaces=Object.fromEntries(groups.map(name=>[name,feature(db,deck,name,'shell',art)]))
  for(const [layer,owner] of Object.entries(surfaces)){
    const rep=db.add('representation','interior/'+layer,layer,{layer,selectionFallback:deck},art)
    db.link(rep,'depicts',owner,art)
  }
  details(db,surfaces.carpet,{'floor finish':1,slab:1,'edge strips':2,'aisle lines':4,'track strips':4},art)
  for(const side of [-1,1]){
    const wall=surfaces['wall'+side],roof=surfaces['roof'+side],bins=surfaces['bins'+side]
    const doors=nodes.filter(d=>d.kind==='Doors'&&Math.sign(d.pos[1])===side)
    details(db,wall,{'inner skin':1,'outer skin':1,'end closures':2,trim:2},art)
    details(db,roof,{'outer roof':1,'edge closures':2},art)
    details(db,bins,{cove:1,'light strip':1},art)
    for(let i=0;i<12;i++){
      feature(db,roof,'roof bay',i,art,{x:-.08+i*1.28})
      const front=feature(db,bins,'bin front',i,art,{x:.06+i*1.25})
      feature(db,front,'recessed handle','center',art)
    }
    for(const row of rows){
      const x=row.pos[0],pair=row.id.slice(12,-1)+(side<0?'L':'R')
      const position=db.ref('pairPosition',pair)
      if(doors.every(d=>Math.abs(x-d.pos[0])>d.size[0]/2+.19)){
        const window=feature(db,wall,'window',pair,art,{x})
        details(db,window,{surround:1,reveal:1,glazing:1,trim:1},art)
      }
      details(db,wall,{'panel seam':1,'lower recess':1},art,pair)
      details(db,surfaces.carpet,{'foot pads':4,'floor entry':1,'underfloor supports':2},art,pair)
      details(db,bins,{'channel infill':2,'panel backing':1},art,pair)
      const placard=feature(db,bins,'row placard',pair,art,{x:x+.145})
      db.link(placard,'assignedTo',position,art,{role:'label'})
    }
    const cap=feature(db,surfaces.ends,'end cap',side,art,{x:side<0?-.08:15.28})
    details(db,cap,{'central panel':1,'side trim':2,ribs:19},art)
  }
  for(const [i,x] of [1.59,7.91,13.69].entries())feature(db,deck,'EXIT sign',i,art,{x,faces:2})
}
