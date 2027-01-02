const fs=require('node:fs')
const {systemGraph}=require('../src/systemGraph.mjs')
const {identities}=require('../src/identity.mjs')
const {workPlan}=require('../src/work.mjs')
const model=require('../data/aircraft.json')
const identity={version:1,aircraft:'RA-52-001',configuration:'RA-52-A',source:'RA-52 workshop sample'}
const observed='2026-12-30T12:00:00Z'
const due='2026-12-30T10:00:00Z'
const records=new Map()
function task(id,status='accepted',deadline){
  const row={id,status,observed}
  if(status==='accepted')row.finished='2026-12-30T11:05:00Z'
  if(deadline)row.due=deadline
  records.set(id,row)
}
for(const row of ['04','05','06','07']){
  const lamp='LT-'+row+'L',wire='W-'+lamp
  for(const id of model.manufacturing.plans[lamp])task(id)
  task('site:J-FL')
  task('mount:J-FL')
  const kit='kit:'+wire
  records.set(kit,{id:kit,status:row==='07'?'missing':'received',label:'Connector kit '+row+'L',promised:due,observed})
  if(row==='07'){
    task('join:'+wire,'pending',due)
    task('inspect:'+wire,'pending','2026-12-30T14:00:00Z')
    task('close:'+wire,'pending','2026-12-30T15:00:00Z')
  }
  if(row==='06'){
    task('close:'+wire,'pending')
    task('inspect:'+wire,'active')
  }
  if(row==='05'||row==='06'){
    const id='finding:close:'+wire
    records.set(id,{id,observed,status:row==='05'?'passed':'corrected',detail:'Loose termination at the lamp',action:'Recrimp and verify retention',hours:row==='05'?1.5:2,cycles:1})
  }
  if(row==='04'){
    task('join:'+wire,'pending')
    task('inspect:'+wire,'pending')
    task('close:'+wire,'pending')
  }
}
for(const id of model.manufacturing.plans['LT-08L'])task(id,'pending')
task('mount:mainDeck_row7L','pending')
for(const type of ['power','data']){
  const link=type+'/ZONE-FL/SEB-7L'
  task('connect:'+link,'pending')
  task('check:'+link,'pending')
  const id='lead:'+link
  records.set(id,{id,observed,status:type==='data'?'missing':'received',label:type+' lead',promised:due})
}
const plan=workPlan(model,identities(model,systemGraph(model)))
for(const [id,location] of plan.locations){
  if(records.has(id))continue
  const {row,side,system}=location
  if(row===null){
    if(id.startsWith('install:')){
      records.set(id,{id,status:'accepted',observed,finished:'2026-12-30T10:00:00Z'})
      continue
    }
    if(id.endsWith('J-AL'))continue
    task(id)
    continue
  }
  if(row===13&&side==='R')continue
  if(row===8&&side==='L'&&system==='Lighting')continue
  const complete=row<8||side==='R'&&row<11
  const starter=id.startsWith('site:')||id.startsWith('mount:mainDeck')||id.startsWith('support:')
  task(id,complete||starter?'accepted':'pending')
}
for(const [id,material] of plan.materials){
  if(records.has(material)||!records.has(id))continue
  const {row,side}=plan.locations.get(id)
  const missing=side==='R'&&row===11
  records.set(material,{id:material,status:missing?'missing':'received',label:material.startsWith('kit:')?'Connector kit '+row+side:'Seat lead '+row+side,promised:due,observed})
}
for(const [id,record] of records){
  if(!plan.applicable.has(id))continue
  record.plannedHours=id.startsWith('mount:')?1:.5
  record.bookedHours=record.status==='accepted'?record.plannedHours:record.status==='active'?.25:0
  if(record.status==='accepted'&&id==='join:W-LT-03R'){
    record.due=due
    record.bookedHours=1.25
  }
}
for(const row of ['02R','03R','09R']){
  const id='finding:close:W-LT-'+row
  records.set(id,{id,observed,status:'passed',detail:'Harness retention',action:'Replace saddle and inspect',hours:row==='03R'?3:1,cycles:row==='03R'?2:1})
}
for(const [part,status,installed,required] of [['IFE-7A','installed','A','A'],['IFE-9C','replaced','B','B'],['IFE-11D','installed','A','B'],['LT-05L','repaired','A','A']]){
  const id='revision:'+part
  const record={id,observed,status,installed,required,serial:'RA52-'+part+'-02'}
  if(status==='replaced')record.previous='RA52-'+part+'-01'
  records.set(id,record)
}
const snapshot={...identity,kind:'snapshot',id:'sample-1',revision:1,coverage:'cabin',observed,recorded:observed,records:[...records.values()]}
const time='2026-12-30T12:15:00Z'
const update={...identity,kind:'update',id:'receipt-2',base:1,revision:2,observed:time,recorded:time,records:[{...records.get('kit:W-LT-07L'),status:'received',observed:time}]}
const alternate={
  ...snapshot,aircraft:'RA-52-002',configuration:'RA-52-B',id:'sample-B-1',
  records:[
    {id:'revision:IFE-7A',status:'installed',serial:'RA52-002-7A',installed:'B',required:'B',observed},
    ...[...records.values()].filter(r=>r.id.startsWith('install:Fuselage_paxRailL')),
    {id:'mount:mainDeck_row7L',status:'accepted',finished:'2026-12-30T11:05:00Z',observed},
    {id:'shielded:data/ZONE-FL/SEB-7L',label:'Shielded data lead',status:'received',promised:due,observed},
    {id:'connect:data/ZONE-FL/SEB-7L',status:'accepted',finished:'2026-12-30T11:30:00Z',observed},
    {id:'shield:data/ZONE-FL/SEB-7L',status:'pending',observed},
    {id:'check:data/ZONE-FL/SEB-7L',status:'pending',observed}
  ]
}
for(const [name,report] of Object.entries({snapshot,receipt:update,alternate})){
  fs.mkdirSync('data/status',{recursive:true})
  fs.writeFileSync('data/status/'+name+'.json',JSON.stringify(report,null,2)+'\n')
}
