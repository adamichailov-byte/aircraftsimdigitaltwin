export function summarize(plan,results,ids){
  const rows=[...new Set(ids)].map(id=>results.get(id))
  const reported=rows.filter(r=>r.fact)
  const labor=reported.filter(r=>r.fact.plannedHours!==undefined&&r.fact.bookedHours!==undefined)
  const findings=rows.filter(r=>r.finding)
  const inspected=rows.filter(r=>r.id.startsWith('inspect:W-LT-')&&
    (r.state==='Accepted'||results.get('close:'+r.id.slice(8))?.finding))
  const open=findings.filter(r=>r.finding.status!=='passed').length
  const hours=findings.reduce((sum,r)=>sum+r.finding.hours,0)
  const cycles=findings.reduce((sum,r)=>sum+r.finding.cycles,0)
  const late=rows.filter(r=>r.late>0)
  const accepted=rows.filter(r=>r.state==='Accepted').length
  const count=rows.length
  return {rows,count,accepted,reported:reported.length,open,hours,cycles,
    affected:findings.length,inspected:inspected.length,
    rate:inspected.length?findings.length/inspected.length:null,
    overdue:late.filter(r=>r.state!=='Accepted').length,
    historical:late.filter(r=>r.state==='Accepted').length,
    maxLate:Math.max(0,...late.map(r=>r.late)),
    planned:labor.reduce((sum,r)=>sum+r.fact.plannedHours,0),
    booked:labor.reduce((sum,r)=>sum+r.fact.bookedHours,0),
    laborCount:labor.length}
}

export function aggregate(plan,results,dimension){
  const groups=new Map()
  for(const [id,position] of plan.locations){
    const key=dimension==='row'?(position.row?'Row '+position.row:'Shared'):position[dimension]
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(id)
  }
  return [...groups].map(([key,ids])=>({key,...summarize(plan,results,ids)}))
}

export function metric(layer,s){
  if(layer==='Quality')return s.rate===null?'No inspections':s.affected+' / '+s.inspected+' · '+Math.round(s.rate*100)+'%'+(s.inspected<5?' · Small sample':'')
  if(layer==='Labor')return s.laborCount?s.booked+' / '+s.planned+' h · '+s.laborCount+' tasks':'No labor reports'
  if(layer==='Rework')return s.hours+' h · '+s.open+' open · '+s.cycles+' cycles'
  if(layer==='Delay')return s.overdue+' overdue · '+s.historical+' completed late'
  return s.accepted+' / '+s.count+' accepted · '+s.reported+' reported'
}

export function rank(layer,s){
  if(layer==='Quality')return s.rate??-1
  if(layer==='Labor')return s.laborCount?s.booked-s.planned:-Infinity
  if(layer==='Rework')return s.hours
  if(layer==='Delay')return s.maxLate
  return s.count-s.accepted
}
