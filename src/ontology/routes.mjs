import {source,sorted,evidence,freeze} from './index.mjs'
import {occurrence,depiction,details,feature} from './cabin.mjs'
import {segmentsFor} from '../systemGraph.mjs'
import {servicePath,fitting} from '../psuPath.mjs'

function sectionOwner(db,host,owner){
  if(owner==='deck')return db.ref('deck','main')
  if(owner==='frame'||owner==='shell')return db.ref('module',host+'.'+owner)
  return occurrence(db,owner)
}
function path(db,edge,role,points,proof,properties){
  const connection=db.ref('connection',edge.id)
  const route=db.add('route',edge.id+'/'+role,role,{points,unit:'m',...properties},proof,[connection,role])
  db.link(connection,'follows',route,proof)
  return route
}
export function routes(db,model,graph){
  for(const edge of graph.edges){
    if(!edge.points)continue
    const {id,physical,service,medium}=edge
    const proof=evidence('src/systemGraph.mjs','edges/'+id,'imported',{basis:edge.provenance,
      generator:physical?'seatPath.mjs':service?'psuPath.mjs':edge.route?'stored polyline':'illustrative'})
    const route=path(db,edge,'assembled',edge.points,proof,{frame:'deck XYZ',medium,
      boundary:edge.boundary,extent:edge.boundary?'partial':'complete',radius:edge.radius,host:physical?.host||service?.host})
    if(edge.origin==='air'){
      const rep=db.add('representation',id+'/duct','Duct run',{radius:edge.radius,unit:'m'},depiction('air','ducts/'+id))
      db.link(rep,'depicts',route,proof)
    }
    if(physical){
      const host=physical.host
      db.link(db.ref('module',host+'.loom'),'associatedWith',db.ref('connection',id),proof,{role:'hosted route'})
      for(const [i,section] of physical.sections.entries()){
        const owner=sectionOwner(db,host,section.owner)
        const localOrigin=section.owner==='deck'?[0,0,0]:model.systems.devices[section.owner]?.center||model.nodes[host].pos
        const sectionKey=db.add('section',id+'/'+i,'Route section '+(i+1),{...section,ordinal:i,host,medium,
          frame:'deck XYZ',unit:'m',localOrigin,local:section.points.map(p=>p.map((v,j)=>v-localOrigin[j]))},
          evidence('src/seatPath.mjs',id+'/sections/'+i,'imported'),[route,String(i)])
        db.link(sectionKey,'sectionOf',route,proof,{ordinal:i})
        db.link(sectionKey,'routeOwner',owner,proof)
        if(section.flex)db.link(sectionKey,'flexTarget',sectionOwner(db,host,section.flex),proof)
      }
    }
    if(service||edge.target.startsWith('VENT-')){
      const host=service?.host||'PSU-'+model.air.units[edge.target].pair.slice(12)
      const row=model.psu.rows[host]
      const kind=service?.kind||'vent'
      const index=row.seats.findIndex(s=>Object.values(s).includes(edge.source)||Object.values(s).includes(edge.target))
      const local=servicePath(kind,index)
      path(db,edge,'panel detail',local,evidence('src/psuPath.mjs','servicePath/'+kind+'/'+index,'depiction'),
        {frame:'panel XYZ',host,kind,index,anchor:fitting(kind,index),orientation:kind==='call'?'reversed':'forward'})
    }
  }
}
export function fixtures(db,model){
  for(const [id,item] of sorted(model.manufacturing.hardware)){
    const proof=source('manufacturing/hardware/'+id)
    const owner=occurrence(db,item.owner)
    const target=db.add('fixture',id,item.kind,{...item,frame:'deck XYZ',unit:'m'},proof)
    db.record('manufacturing/hardware/'+id,[target])
    db.link(target,'fixtureFor',owner,proof)
    const art=depiction('hardware',item.kind)
    if(item.kind==='Mounting cradle'){
      details(db,target,{plate:1,'edge rails':2,supports:2,'bolt groups':4},art)
      db.link(owner,'mountedOn',target,proof,{interface:'illustrative cradle',role:'design assumption'})
    }else if(item.kind==='Harness saddle'){
      details(db,target,{base:1,'side walls':2,straps:2,tabs:4,'bolt groups':8},art)
      db.link(owner,'retainedBy',target,proof,{scope:'local span',state:'design'})
    }else if(item.kind==='Hinged cover'){
      details(db,target,{leaf:1,reinforcement:2,markings:2,latch:1,'hinge pins':3},art)
      feature(db,target,'hinge','local X',art,{offset:[0,0,-.107],viewerY:.054})
      db.link(owner,'coveredBy',target,proof,{scope:'local access point',state:'closed'})
    }else throw Error('Unknown hardware '+id)
  }
}
// Render spans are generated only for callers requesting geometry sharing.
export function segmentMembership(graph){
  const segments=segmentsFor(graph.edges)
  return freeze(segments.map(({a,b,edges,section})=>({
    a:[...a],b:[...b],owner:section?.owner,flex:section?.flex,medium:edges[0].medium,
    links:edges.map(edge=>({id:edge.id,direction:edge.points.some((p,i)=>i&&p.every((v,j)=>v===b[j])&&edge.points[i-1].every((v,j)=>v===a[j]))?1:-1})).sort((x,y)=>x.id.localeCompare(y.id))
  })))
}
