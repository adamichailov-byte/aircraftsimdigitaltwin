import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {tools,validate,query} from './queries.mjs'
import {configure} from './providers.mjs'
import {contentId,examples} from '../src/aiContext.mjs'
import {createFeed} from '../src/feed.mjs'
import {identities} from '../src/identity.mjs'
import {systemGraph} from '../src/systemGraph.mjs'
import {workPlan,evaluate} from '../src/work.mjs'
import {compareBuilds} from '../src/configuration.mjs'
import {createPreview} from '../preview.cjs'
import {designFor} from '../src/ontology/design.mjs'

const local = 'http://127.0.0.1:5175'
const read = file=>JSON.parse(readFileSync(new URL('../data/'+file+'.json',import.meta.url),'utf8'))
const aircraft = read('aircraft')
const modelId = await contentId(aircraft)
const catalog = identities(aircraft,systemGraph(aircraft))
const plan = workPlan(aircraft,catalog)
const reports = new Map()

async function register(feed,work) {
  const history = feed.history.map(item=>item.report)
  const {aircraft,configuration,revision,observed} = feed.report
  const records = new Map(feed.records)
  reports.set(await contentId(history),{aircraft,configuration,revision,observed,records,plan:work,
    results:evaluate(work,records,observed),source:history.map(r=>r.id).join(' + ')})
}

const feed = createFeed(plan)
feed.apply(read('status/snapshot'))
await register(feed,plan)
feed.apply(read('status/receipt'))
await register(feed,plan)
const alternate = compareBuilds(aircraft,plan,read('status/alternate'))
await register(alternate.feed,alternate.plan)

const views = new Set(['orbit','walk','ontology','systems','electrical','diagram','status'])
const provider = await configure().catch(error=>{
  console.error(error.message)
  process.exit(1)
})
const sessions = new Map()
const calls = []
let busy = false

async function api(req,res) {
  function send(status,data) {
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify(data))
  }
  if (req.headers.host !== '127.0.0.1:5175' || req.headers.origin !== local ||
      req.method !== 'POST' || req.headers['content-type'] !== 'application/json')
    return send(403,{error:'Use the local Cabin Atlas viewer.'})
  let body = ''
  req.setEncoding('utf8')
  for await (const chunk of req) {
    body += chunk
    if (body.length>4096) return send(413,{error:'Request too large.'})
  }
  const data = JSON.parse(body)
  const now = Date.now()
  for (const [id,session] of sessions) if (session.expires<=now) sessions.delete(id)
  if (data.newSession) {
    if (data.session) sessions.delete(data.session)
    if (sessions.size>=32) return send(429,{error:'Too many open sessions.'})
    const session = randomUUID()
    sessions.set(session,{expires:now+900000})
    return send(200,{session,provider:provider.name,model:provider.model,remaining:5-calls.length})
  }
  const session = sessions.get(data.session)
  if (!session) return send(401,{error:'Session expired. Choose New chat.'})
  if (data.modelId!==modelId || !views.has(data.view) || data.scope!=='cabin')
    return send(409,{error:'Viewer and server differ. Rebuild and reopen Cabin Atlas.'})
  const report = reports.get(data.reportId)
  if (report && ['aircraft','configuration','revision'].some(key=>report[key]!==data[key]))
    return send(409,{error:'Report identity mismatch. Reload the viewer.'})
  if (typeof data.question!=='string'||!data.question.trim()||data.question.length>320)
    return send(400,{error:'Enter a question of up to 320 characters.'})
  const previous = session.reportId===data.reportId ? session.subject : undefined
  let selection
  if (data.selection) {
    const {id,type} = data.selection
    if (typeof id!=='string'||id.length>180||typeof type!=='string')
      return send(400,{error:'Clear the selection and try again.'})
    const design = designFor(aircraft,report?.configuration)
    const found = design.resolve(id,type)
    if (!found.key) return send(400,{error:'This selection has no unique design record. Clear it and use an exact name.'})
    const item = design.entity(found.key)
    selection = {type:item.type,id:item.id}
  }
  function run(request,guided) {
    const result = query(aircraft,report,request,{selection,previous,question:data.question})
    const known = ['known','partial'].includes(result.outcome)
    const subject = known && request.tool!=='shared_sources' ? result.ids[0] : undefined
    session.subject = subject
    session.replies = new Map()
    if (result.outcome==='ambiguous') {
      for (const {type,id} of result.ids.slice(0,3)) {
        const name = type+':'+id
        session.replies.set('Use '+name,{tool:request.tool==='resolve_name'?'inspect_part':request.tool,
          args:{...request.args,subject:name}})
      }
    }
    if (subject?.type==='task'&&request.tool!=='explain_task')
      session.replies.set('Why is '+subject.id+' blocked?',{tool:'explain_task',args:{subject:subject.id}})
    if (subject?.type==='occurrence'&&request.tool==='trace_service'&&['power','data'].includes(request.args.medium)) {
      const medium = request.args.medium==='power'?'data':'power'
      session.replies.set('What about '+medium+'?',{tool:'trace_service',args:{medium,direction:request.args.direction}})
    }
    if (request.tool==='explain_task') {
      const material = report?.plan.materials.get(subject?.id)
      if (material&&report.records.get(material)?.status==='missing')
        session.replies.set('What if '+material+' arrived?',{tool:'receive_material',args:{subject:material}})
    }
    session.reportId = data.reportId
    session.topic = request.tool
    session.expires = Date.now()+900000
    send(200,{...result,subject,replies:[...session.replies.keys()],guided,remaining:5-calls.length})
  }
  if (data.reply) {
    const next = session.reportId===data.reportId && session.replies?.get(data.question)
    if (!next) return send(409,{error:'The report or conversation changed. Ask again with the current record ID.'})
    return run(next,true)
  }
  const example = examples.find(item=>item.question===data.question)
  if (provider.name==='offline'||data.guided) {
    if (!example) return send(400,{error:'Choose a guided example.'})
    return run(example,true)
  }
  // One local visitor per process. Reloading or starting a chat cannot reset this allowance.
  if (busy || calls.length>=5 || calls.filter(time=>now-time<60000).length>=2)
    return send(429,{error:'Local limit: 2 calls per minute, 5 per launch. Guided examples are available.'})
  busy = true
  calls.push(now)
  try {
    const messages = [
      {role:'system',content:'Choose one function. Copy explicit names or IDs verbatim, even when a different record is selected. Otherwise omit subject for the current selection or previous subject. Use blocked_areas for what needs attention. Use unsupported for unrelated or unsupported requests. No prose. Only whole-cabin totals are available.'},
      {role:'user',content:JSON.stringify({view:data.view,selection,previous,previousTopic:previous?session.topic:undefined,question:data.question})}
    ]
    const call = await provider.choose(messages,tools)
    const request = validate(call)
    if (!request) return send(502,{error:'Invalid tool request. No action taken.'})
    run(request,false)
  } catch (error) {
    send(502,{error:error instanceof SyntaxError?'Invalid tool arguments.':error.message})
  } finally {
    busy = false
  }
}

createPreview((req,res)=>api(req,res).catch(()=>res.writeHead(400).end())).listen(5175,'127.0.0.1',()=>{
  console.log('Cabin Atlas · '+provider.name+' · '+local+'/')
  console.log('Open AI connection in the viewer. Press Ctrl+C to end this session.')
})
