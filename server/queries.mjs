import {designFor} from '../src/ontology/design.mjs'
import {media} from '../src/ontology/index.mjs'
import {inspect,trace,sharedSources} from '../src/ontology/queries.mjs'
import {aggregate} from '../src/analytics.mjs'
import {evaluate} from '../src/work.mjs'

const subject = {type:'string',description:'Exact name or ID from the question, e.g. Screen 7A, 7A, join:W-LT-07L. Omit for the current subject.'}
const medium = {type:'string',enum:Object.keys(media)}
const direction = {type:'string',enum:['upstream','downstream']}
const definitions = {
  seat_count:['Count passenger seats, pairs and rows.'],
  task_counts:['Total tasks by state in the entire cabin.'],
  blocked_areas:['Rank cabin areas by blocked tasks and explain the leading area.'],
  resolve_name:['Find typed matches for a name or identifier.',{subject}],
  inspect_part:['Identify a selection or inspect a seat, part, equipment and reported installation.',{subject}],
  trace_service:['Trace one service. Use upstream for sources, downstream for loads.',{subject,medium,direction},['medium']],
  shared_sources:['Find common suppliers of two devices for one service.',{subject,other:subject,medium},['subject','other','medium']],
  explain_task:['Explain the state and prerequisites of one work task.',{subject}],
  receive_material:['What if a missing kit or lead arrived? Simulate one material receipt.',{subject}],
  evidence:['Show the source records for one ID or name.',{subject}],
  unsupported:['Anything outside these functions, including requests to edit data.']
}
export const tools = Object.entries(definitions).map(([name,[description,properties={},required=[]]])=>({
  type:'function',function:{name,description,parameters:{type:'object',properties,required,additionalProperties:false}}
}))

export function validate(call) {
  if (typeof call?.name!=='string'||!Object.hasOwn(definitions,call.name)) return null
  const [,fields={},required=[]] = definitions[call.name]
  const args = typeof call.arguments==='string'?JSON.parse(call.arguments):call.arguments
  if (!args || typeof args!=='object' || Array.isArray(args) || required.some(k=>!Object.hasOwn(args,k))) return null
  for (const [k,v] of Object.entries(args)) {
    if (!Object.hasOwn(fields,k)||typeof v!=='string'||!v.trim()||v.length>120||fields[k].enum&&!fields[k].enum.includes(v)) return null
  }
  return {tool:call.name,args}
}

const pageSize = 12
const depth = 12
const typed = ({type,id})=>({type,id})
const location = proof=>proof.artifact+' '+proof.locator
const normalize = text=>text.trim().toLowerCase().replace(/\s+/g,' ')
const aliases = new WeakMap()
function lookup(db,text,type) {
  if (!aliases.has(db)) {
    const index = new Map()
    for (const entity of db.entities()) {
      for (const name of new Set([entity.id,entity.title,entity.type+':'+entity.id])) {
        if (!name) continue
        const key = normalize(name)
        if (!index.has(key)) index.set(key,new Set())
        index.get(key).add(entity)
      }
    }
    aliases.set(db,index)
  }
  const index = aliases.get(db)
  const key = normalize(text)
  const names = index.get(key) || index.get(key.replace(/^seat (\d+[a-z])$/,'$1'))
  return [...(names||[])].filter(e=>!type||e.type===type)
}

function production(tool,r,finish) {
  const rows = [...r.results.values()]
  if (tool==='task_counts') {
    const counts = {Accepted:0,Ready:0,Blocked:0,Active:0,Unknown:0}
    for (const row of rows) counts[row.state]++
    return finish(rows.length+' tasks · '+Object.entries(counts).map(([key,n])=>key+' '+n).join(' · '),
      {total:rows.length,counts},[],[r.source,'src/work.mjs · evaluate'])
  }
  const areas = aggregate(r.plan,r.results,'zone').map(({key,rows})=>({
    area:key,blocked:rows.filter(row=>row.state==='Blocked')
  })).sort((a,b)=>b.blocked.length-a.blocked.length)
  const max = areas[0]?.blocked.length || 0
  const counts = areas.map(a=>({area:a.area,count:a.blocked.length}))
  if (!max) return finish('No blocked tasks in this sample.',{counts},[],[r.source],'empty')
  const leaders = areas.filter(a=>a.blocked.length===max)
  const lines = [],ids = [],records = [r.source,'src/work.mjs · evaluate and plan.locations']
  for (const {area,blocked} of leaders) {
    const failed = blocked.flatMap(row=>row.gates.filter(g=>g.met===false))
    const gates = new Set(failed.map(g=>g.id))
    const example = blocked[0]
    lines.push(area+' has '+max+' blocked tasks with '+gates.size+' distinct failed prerequisites. Example: '+example.id+' needs '+
      example.gates.filter(g=>g.met===false).map(g=>g.id).join(', ')+'.')
    ids.push({type:'task',id:example.id})
    records.push(...example.gates.map(g=>example.id+' · '+g.id+' · '+(r.records.get(g.id)?.status||'unknown')+' · '+g.reason))
  }
  return finish(lines.join('\n')+'\n'+counts.map(a=>a.area+' '+a.count).join(' · '),{counts},ids,records)
}

function receipt(r,entity,finish) {
  const id = entity.id
  const old = r.records.get(id)
  if (!old) return finish('No reported material state for '+id+'.',{},[typed(entity)],[r.source],'unknown',[id])
  if (old.status!=='missing') return finish(id+' is already '+old.status+'. No assumption applied.',{},[typed(entity)],[r.source,id],'empty')
  const copy = new Map(r.records)
  copy.set(id,{...old,status:'received'})
  const after = evaluate(r.plan,copy,r.observed)
  const changes = [],remaining = []
  for (const [key,row] of after) {
    const before = r.results.get(key).state
    if (row.state!==before) changes.push(key+' · '+before+' → '+row.state)
    if (row.material===id) for (const g of row.gates) if (!g.met) remaining.push(key+' still needs '+g.id)
  }
  return finish(['Scenario only · Assume receipt of '+id+'.',changes.length+(changes.length===1?' task changes.':' tasks change.')+' The sample report is unchanged.',
    ...changes.slice(0,pageSize),...remaining.slice(0,pageSize)].join('\n'),
    {total:changes.length,remaining},[typed(entity),{type:'task',id:entity.properties.task}],
    [r.source,id+' · '+old.status,'src/work.mjs · evaluate'],changes.length?'known':'empty')
}

export function query(model,report,{tool,args={}},context={}) {
  const db = designFor(model,report?.configuration)
  const scope = report ? [report.aircraft,report.configuration,'Sample revision '+report.revision,report.observed].join(' · ') :
    db.design+' · Design only. This report is missing, incomplete or different from the server copy.'
  function finish(answer,facts={},ids=[],records=[],outcome='known',missing=[],truncated=false) {
    const evidence = [...new Set(records)]
    truncated ||= ids.length>pageSize || evidence.length>pageSize
    return {scope,answer,outcome,facts,ids:ids.slice(0,pageSize),evidence:evidence.slice(0,pageSize),
      missing:missing.slice(0,pageSize),truncated,complete:!truncated&&!missing.length&&['known','empty'].includes(outcome)}
  }
  const ask = (text,field)=>finish(text,{},[],[],'unknown',[field])
  if (tool==='unsupported') return ask('Try a cabin part, a service path or a sample work task.','supported question')
  if (tool==='seat_count') {
    const pairs = Object.values(model.psu.rows)
    const seats = pairs.flatMap(pair=>pair.seats)
    const rows = new Set(seats.map(item=>item.seat.slice(0,-1))).size
    return finish(seats.length+' seats in '+pairs.length+' pairs across '+rows+' rows.',{seats:seats.length,pairs:pairs.length,rows},[],['data/aircraft.json /psu/rows'])
  }
  if (!report&&['task_counts','blocked_areas','explain_task','receive_material'].includes(tool))
    return ask('A matching sample report is required for this question.','report')
  if (tool==='task_counts'||tool==='blocked_areas') return production(tool,report,finish)
  const type = tool==='explain_task'?'task':tool==='receive_material'?'material':undefined
  if (!args.subject && context.selection && context.previous &&
      (context.selection.id!==context.previous.id||context.selection.type!==context.previous.type)) {
    const choices = [context.selection,context.previous].filter(item=>!type||item.type===type)
    if (choices.length===2)
      return finish('Do you mean the selected '+choices[0].id+' or the earlier '+choices[1].id+'? Include the ID in your question.',
        {},choices,[],'ambiguous',['subject'])
    if (choices.length===1) context = {...context,selection:choices[0]}
  }
  const selected = context.selection || context.previous
  const resolved = []
  for (const name of tool==='shared_sources'?[args.subject,args.other]:[args.subject]) {
    if (!name&&!selected) return ask('Which part or record do you mean? Include its name or ID.','subject')
    let matches = name ? lookup(db,name,type) : lookup(db,selected.id,type||selected.type)
    if (name && context.question) {
      // A provider may normalize a title to an ID, but may not invent a subject.
      const question = normalize(context.question)
      const mentions = text=>{
        if (!text) return false
        const token = normalize(text)
        let i = question.indexOf(token)
        while (i>=0) {
          if (!/[a-z0-9_-]/.test(question[i-1]||'')&&!/[a-z0-9_-]/.test(question[i+token.length]||'')) return true
          i = question.indexOf(token,i+1)
        }
        return false
      }
      if (!mentions(name)) matches = matches.filter(e=>mentions(e.id)||mentions(e.title)||e.id===selected?.id)
    }
    if (!matches.length) return ask('No verified match. Use the exact '+(type||'part')+' name or ID.','subject')
    if (matches.length>1 || tool==='resolve_name') {
      const choices = matches.slice(0,pageSize).map(e=>e.type+':'+e.id+' · '+e.title)
      return finish((matches.length>1?'Which record? ':'')+choices.join('\n'),{total:matches.length},matches.map(typed),
        matches.slice(0,pageSize).map(e=>location(e.evidence)),matches.length>1?'ambiguous':'known')
    }
    resolved.push(matches[0])
  }
  const [entity,other] = resolved
  const {key,id,title} = entity
  const ids = resolved.map(typed)
  const records = resolved.map(e=>location(e.evidence))
  if (tool==='receive_material') return receipt(report,entity,finish)
  if (tool==='explain_task') {
    const row = report.results.get(id)
    if (!row) return ask('No applicable task in this build.','task')
    const gates = row.gates.map(g=>g.id+' · '+(report.records.get(g.id)?.status||'unknown')+' · '+g.reason)
    const missing = row.gates.filter(g=>g.met===null).map(g=>g.id)
    if (!row.fact) missing.push(id)
    const conflict = row.state==='Accepted'&&row.gates.some(g=>g.met===false)
    const unmet = row.gates.filter(g=>g.met===false).map(g=>g.id)
    if (unmet.length) gates.unshift('Unmet: '+unmet.join(', '))
    return finish([title+' ('+id+') · '+row.state,conflict?'Accepted despite a failed gate.':'',...gates].filter(Boolean).join('\n'),
      {state:row.state,gates:row.gates},ids,[...records,report.source,id,...gates],conflict?'conflicting':missing.length?'partial':'known',missing)
  }
  if (tool==='trace_service'||tool==='shared_sources') {
    const {medium,direction='upstream'} = args
    const paths = resolved.map(e=>trace(db,e.key,medium,direction,{depth}))
    const bad = paths.find(p=>p.status!=='known')
    if (bad) return finish(bad.reason,{},ids,records,bad.status==='explicitly absent'?'empty':bad.status,
      bad.status==='explicitly absent'?[]:[medium])
    if (paths.some(p=>p.truncated)) return finish('The trace reached its depth limit.',{},ids,records,'partial',[],true)
    const incomplete = paths.some(p=>p.boundaries.length)
    const witness = path=>{
      records.push(...path.map(s=>s.transfer.id+' · '+location(s.transfer.evidence)))
      return [db.entity(path[0].from).id,...path.map(s=>db.entity(s.to).id)].join(' → ')
    }
    if (other) {
      if (key===other.key) return ask('Choose two different devices.','other')
      const {nearest,common} = sharedSources(db,key,other.key,medium,{depth})
      if (!common.length) return finish('No common '+medium+' source found in the modeled paths.',{total:0},ids,records,incomplete?'partial':'empty')
      if (!nearest.length) return finish('No unambiguous nearest source.',{total:common.length},ids,records,'conflicting')
      const lines = paths.map(p=>witness(p.paths.find(path=>path.at(-1).to===nearest[0].key)))
      return finish('Nearest shared '+medium+' source: '+nearest.slice(0,pageSize).map(e=>e.id).join(', ')+'\n'+lines.join('\n'),
        {total:common.length,nearest:nearest.slice(0,pageSize).map(typed)},[...ids,...common.map(typed)],records,incomplete?'partial':'known')
    }
    const [p] = paths
    return finish(medium+' · '+direction+' · '+p.matches.length+' unique records. Representative path:\n'+witness(p.paths.at(-1))+
      (incomplete?'\nSome routes are logical or end at a model boundary.':''),
      {total:p.matches.length,medium,direction},[...ids,...p.matches.map(typed)],records,incomplete?'partial':'known')
  }
  const result = inspect(db,key)
  if (!result.subject) {
    if (tool==='evidence') return finish(title+' · '+id,{},ids,[...records,...(report?.records.has(id)?[report.source,id]:[])])
    return ask('Use a task ID to explain work or a part ID to inspect the design.','part')
  }
  const links = result.matches
  const assignments = links.filter(n=>['locatedIn','hasAssignment','hostedByPair','servedBy'].includes(n.label))
  const neighbors = [...new Map((assignments.length?assignments:links).map(n=>[n.target.key,n])).values()]
  const lines = [title+' · '+entity.type+' · '+id]
  const gaps = [...result.gaps]
  if (tool!=='evidence') {
    const pair = assignments.find(n=>n.label==='locatedIn')
    if (entity.type==='seatPosition'&&pair) lines.push('Seat pair '+pair.target.id)
    const parts = neighbors.filter(n=>entity.type!=='seatPosition'||n.target.type==='occurrence')
    lines.push('Design: '+(parts.slice(0,pageSize).map(n=>n.target.id).join(', ')||'No linked parts.'))
  }
  for (const link of neighbors.slice(0,pageSize))
    records.push(link.label+' · '+link.target.id+' · '+location(link.assertion.evidence[0]))
  if (report) {
    const owners = entity.type==='seatPosition' ? neighbors.map(n=>n.target) : [entity]
    const revisions = owners.map(e=>report.records.get('revision:'+e.id)).filter(Boolean)
    for (const row of revisions.slice(0,pageSize)) {
      lines.push([row.id,row.status,row.serial,row.observed].filter(Boolean).join(' · '))
      records.unshift(report.source+' · '+row.id)
    }
    if (tool==='inspect_part') {
      const missing = owners.filter(e=>e.type==='occurrence'&&!report.records.has('revision:'+e.id))
      if (missing.length) gaps.push('No installation revision record for '+missing.slice(0,pageSize).map(e=>e.id).join(', ')+'.')
      lines.push('Design links alone do not confirm installation.')
    }
  }
  lines.push(...gaps.slice(0,pageSize))
  return finish(lines.join('\n'),{total:links.length},[...ids,...neighbors.map(n=>typed(n.target))],records,
    result.status==='conflicting'?'conflicting':gaps.length?'partial':links.length?'known':'empty',gaps,neighbors.length<links.length)
}
