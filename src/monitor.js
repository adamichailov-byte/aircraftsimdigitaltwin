import {compareBuilds} from './configuration.mjs'
import alternate from '../data/status/alternate.json'
import {aggregate,metric,rank,summarize} from './analytics.mjs'
import {createFeed,channelName} from './feed.mjs'
import {workPlan,evaluate} from './work.mjs'
import sample from '../data/status/snapshot.json'
import {identities,build} from './identity.mjs'
import {drawDiagram,pathsFor,diagramGroups,labels} from './diagram.mjs'

const $=q=>document.querySelector(q)
function element(parent,tag,label,action){
  const el=document.createElement(tag)
  el.textContent=label
  if(action) el.onclick=action
  parent.append(el)
  return el
}

export function monitor(model,explorer,actions){
  const graph=explorer.graph
  const index=identities(model,graph)
  const {parts,links}=index
  const plan=workPlan(model,index)
  const comparison=compareBuilds(model,plan,alternate)
  const feed=createFeed(plan)
  feed.apply(sample)
  let warning=''
  const channel=location.protocol==='http:'&&location.hostname==='127.0.0.1'&&typeof BroadcastChannel!=='undefined'?new BroadcastChannel(channelName):null
  function receive(report){
    try{
      if(!feed.apply(report,true))return
      warning=''
    }catch(error){warning=error.message}
    refresh()
  }
  if(channel)channel.onmessage=event=>receive(event.data)
  function refresh(){
    if(!mode||dock.hidden)return
    const active=document.activeElement
    const focus=active?.dataset.subject||active?.textContent
    const parent=dock.contains(active)?dock:info.contains(active)?info:null
    const scroll=[dock.scrollTop,dock.scrollLeft,info.scrollTop]
    draw()
    if(parent) [...parent.querySelectorAll('button')].find(b=>(b.dataset.subject||b.textContent)===focus)?.focus({preventScroll:true})
    ;[dock.scrollTop,dock.scrollLeft,info.scrollTop]=scroll
  }
  let lastMinute
  setInterval(()=>{
    if(!feed.receipt||dock.hidden)return
    const minute=Math.floor(Date.now()/60000)
    if(minute!==lastMinute){lastMinute=minute;refresh()}
  },15000)
  const dock=$('#atlasDock'),info=$('#info')
  const options={medium:'both',expand:false}
  let subject='',mode='',isolated=false,group='',unit='PSU-7L'
  const groups=diagramGroups(graph)
  const name=id=>model.psu.rows[id]?.title||parts.get(id)?.title || (links.has(id)?links.get(id).medium+' · '+parts.get(links.get(id).target).title:id)
  const edge=()=>links.get(subject)
  const device=()=>edge()?.target || subject
  const lighting=()=>!subject || !!model.nodes[subject] || !!edge()?.cable || !graph.nodes[device()]&&!model.psu.rows[subject]
  const select=id=>actions.select(id)
  function open(next,id){
    mode=next
    comparing=false
    if(!plan.scope.get(id)?.has(selectedTask))selectedTask=''
    subject=parts.has(id)||links.has(id)||model.psu.rows[id]?id:''
    if(!subject)group=''
    if(subject)region=null
    if(next==='diagram' && !pathsFor(graph,subject).length) subject=''
    options.medium=edge()?.medium||'both'
    options.expand=isolated=false
    if(model.psu.rows[subject])explorer.select(subject)
    if(!lighting() && graph.nodes[device()]){
      const node=graph.nodes[device()]
      if(node.row)unit=node.row
      if(model.psu.parts[device()]&&!node.row)explorer.select(unit,false,device())
      else explorer.select(device())
    }
    draw()
  }
  function draw(){
    dock.replaceChildren()
    info.replaceChildren()
    const toolbar=element(dock,'div','')
    toolbar.className='monitorTools'
    element(toolbar,'strong',mode==='diagram'?'Connections':'Aircraft status')
    const toggle=(label,active,action)=>{
      const b=element(toolbar,'button',label,action)
      b.setAttribute('aria-pressed',String(active))
      return b
    }
    if(mode==='status')drawStatus(toolbar,toggle)
    if(mode==='diagram'){
      const paths=pathsFor(graph,subject)
      if(paths.length>1) for(const [id,label] of [['both',paths.length===2?'Both':'All paths'],...paths.map(p=>[p.type,labels[p.type]])]){
        toggle(label,options.medium===id,()=>{options.medium=id;draw()})
      }
      if(paths.some(p=>p.count>1)) toggle('Branches',options.expand,()=>{options.expand=!options.expand;draw()})
      toggle('Isolate',isolated,()=>{isolated=!isolated;draw()})
      element(toolbar,'button','Fit',()=>{actions.fit();dock.scrollLeft=0})
      element(toolbar,'button','Overview',()=>select(''))
      const body=element(dock,'div','')
      if(subject) drawDiagram(body,graph,subject,options,select)
      else {
        body.className='branchList'
        for(const system of groups){
          const b=element(body,'button',system.title,()=>{group=group===system.key?'':system.key;draw()})
          b.setAttribute('aria-pressed',String(group===system.key))
        }
        const system=groups.find(g=>g.key===group)
        if(system){
          for(const [kind,nodes] of system.groups){
            const detail=element(dock,'details','')
            element(detail,'summary',kind+' · '+nodes.length)
            const choices=element(detail,'div','')
            choices.className='branchList'
            for(const node of nodes)element(choices,'button',node.title,()=>select(node.id)).dataset.subject=node.id
          }
        }else{
          const examples=element(dock,'div','')
          examples.className='branchList'
          for(const id of ['J-FL','IFE-7A','VENT-7A','GR-7L','CALL-7A','MASK-7A']){
            element(examples,'button',name(id),()=>select(id)).dataset.subject=id
          }
        }
      }
    }
    const item=edge()
    if(!subject && mode==='diagram') element(info,'p','Choose a system to browse its equipment, or select a component below to trace its connections.')
    if(mode==='diagram'&&subject&&!pathsFor(graph,subject).length) element(info,'p','No connection modeled for this item.')
    element(info,'h3',item?item.medium+' connection':build.aircraft)
    element(info,'h2',subject?name(subject):mode==='diagram'?'System overview':'Aircraft status')
    if(subject) element(info,'code',subject)
    const buttons=element(info,'div','')
    buttons.className='row'
    element(buttons,'button','Focus',actions.focus)
    element(buttons,'button',mode==='diagram'?'Aircraft status':'Diagram',()=>actions.switch(mode==='diagram'?'status':'diagram'))
    if(!lighting()&&model.psu.parts[device()]&&!graph.nodes[device()].row)
      element(info,'p','Showing '+model.psu.rows[unit].title+' · '+name(device())+' has no separate mesh.')
    if(item){
      element(info,'p',name(item.source)+' → '+name(item.target))
      element(info,'p',(item.interface||labels[item.medium])+' · '+item.provenance+' · '+item.origin)
      if(item.boundary) element(info,'p','Routing boundary at '+item.boundary)
      for(const key of [item.source,item.target]) element(info,'button',name(key),()=>select(key))
    }else if(subject){
      element(info,'p',parts.get(subject)?.role||parts.get(subject)?.source||'Illustrative RA-52 design')
    }
    if(mode==='diagram'&&subject){
      const paths=pathsFor(graph,subject,options.medium)
      for(const path of paths){
        const edges=[...path.upstream,...path.outgoing]
        element(info,'h3',labels[path.type])
        element(info,'p',name(edges[0].source)+' → '+name(edges.at(-1).target))
        if(edges.some(e=>e.boundary))element(info,'p','Routing ends at a modeled boundary.')
        if(edges.some(e=>!e.points))element(info,'p','Includes a logical connection.')
      }
    }
    if(mode==='status'&&comparing)drawComparison()
    else if(mode==='status')drawWork()
    else if(subject){
      const work=plan.scope.get(subject)
      if(work){
        const results=evaluate(plan,feed.records,feed.asOf)
        const blocked=[...work].filter(id=>results.get(id).state==='Blocked').length
        element(info,'p',blocked+' blocked · '+work.size+' applicable tasks')
      }
    }
    actions.paint()
    if(subject&&mode==='diagram'){
      const active=dock.querySelector('.flow [aria-pressed=true]')
      if(active) dock.scrollLeft=Math.max(0,active.offsetLeft+active.offsetWidth-dock.clientWidth+20)
    }
  }
  let layer='Progress',results,selectedTask='',dimension='row',region=null,comparing=false
  const revisions=()=>[...feed.records.values()].filter(r=>r.id.startsWith('revision:'))
  const colors={Ready:'#79e4c5',Blocked:'#ff9874',Active:'#84baff',Accepted:'#55b4a5',Unknown:'#818b9b'}
  const time=value=>value?.replace('T',' ').replace('Z',' UTC')||'Unknown'
  function color(id){
    if(mode!=='status'||!plan.scope.has(id))return null
    if(region&&!region.rows.some(r=>plan.scope.get(id).has(r.id)))return '#596270'
    if(layer==='Revisions'){
      const value=feed.records.get('revision:'+id)
      return !value?'#818b9b':value.required!==value.installed?'#ff9874':value.status==='replaced'?'#c7a1ff':'#79e4c5'
    }
    if(layer==='Labor'||layer==='Quality'){
      const summary=summarize(plan,results,plan.scope.get(id))
      if(layer==='Labor')return !summary.laborCount?'#818b9b':summary.booked>summary.planned?'#ff9874':'#79e4c5'
      return summary.rate===null?'#818b9b':summary.affected?'#ff9874':'#79e4c5'
    }
    const rows=[...plan.scope.get(id)].map(key=>results.get(key))
    if(layer==='Delay')return rows.some(r=>r.late>0)?'#ffb34f':'#818b9b'
    if(layer==='Rework')return rows.some(r=>r.finding?.status==='corrected'||r.finding?.status==='open')?'#ff7e91':rows.some(r=>r.finding)?'#c7a1ff':'#818b9b'
    return colors[['Blocked','Active','Ready','Unknown','Accepted'].find(state=>rows.some(r=>r.state===state))]
  }
  function drawStatus(toolbar,toggle){
    results=evaluate(plan,feed.records,feed.asOf)
    const rows=[...results.values()]
    const count=state=>rows.filter(r=>r.state===state).length
    const reported=rows.filter(r=>r.fact).length
    for(const name of ['Progress','Delay','Rework','Quality','Labor','Revisions'])toggle(name,!comparing&&layer===name,()=>{comparing=false;layer=name;region=null;draw()})
    toggle('Compare builds',comparing,()=>{
      if(comparing){comparing=false;draw();return}
      open('status','IFE-7A')
      comparing=true
      draw()
      actions.focus()
    })
    element(toolbar,'button','All aircraft',()=>{region=null;select('')})
    const file=element(toolbar,'input','')
    file.type='file'
    file.hidden=true
    file.accept='.json'
    file.onchange=async()=>{
      try{receive(JSON.parse(await file.files[0].text()))}
      catch{warning='Cannot read this report';refresh()}
    }
    element(toolbar,'button','Import JSON',()=>file.click())
    if(comparing){
      const heading=element(dock,'div','RA-52-001 · A  →  RA-52-002 · B     /     Screen 7A · Seat pair 7L')
      heading.className='feedLine'
      const grid=element(dock,'table','')
      grid.className='ranking'
      for(const values of [
        ['Equipment','Screen 7A · A','Screen 7A · B'],
        ['Data lead','Standard','Shielded'],
        ['Inspection','Network check','Shield continuity + network check'],
        ['Seat-pair operations','5','6']
      ]){
        const row=element(grid,'tr','')
        for(const value of values)element(row,'td',value)
      }
      return
    }
    const line=element(dock,'div',build.aircraft+' · '+(feed.receipt?'Local test feed':'Sample snapshot')+' · '+time(feed.report.observed)+' · '+(feed.stale()?'Stale':'Current')+(channel?' · Listening':''))
    line.className='feedLine'
    if(warning||feed.gap)element(dock,'p',feed.gap?'Revision gap · fresh snapshot required':warning).className='warning'
    const stats=element(dock,'div',count('Accepted')+' / '+rows.length+' accepted · '+count('Ready')+' ready · '+count('Blocked')+' blocked · '+count('Active')+' active · '+count('Unknown')+' unknown · '+reported+' reported')
    stats.className='feedLine'
    const list=element(dock,'div','')
    list.className='branchList'
    const legends={
      Progress:colors,Delay:{'Late':'#ffb34f','No delay evidence':'#818b9b'},
      Rework:{'Hold':'#ff7e91','Resolved':'#c7a1ff','No finding reported':'#818b9b'},
      Quality:{'Rework recorded':'#ff9874','Inspected':'#79e4c5','No inspection':'#818b9b'},
      Labor:{'Above plan':'#ff9874','Within plan':'#79e4c5','No labor report':'#818b9b'},
      Revisions:{'Revision mismatch':'#ff9874','Replacement':'#c7a1ff','Matches design':'#79e4c5','Unknown':'#818b9b'}
    }
    const legend=legends[layer]
    const key=element(dock,'div','')
    key.className='legend'
    for(const [label,color] of Object.entries(legend))element(key,'span',label).style.setProperty('--mark',color)
    if(layer==='Revisions'){
      for(const record of revisions()){
        const id=record.id.slice(9)
        const label=record.required!==record.installed?'Revision mismatch':record.status
        element(list,'button',name(id)+' · '+label,()=>select(id)).dataset.subject=id
      }
    }
    const alerts=[]
    for(const row of rows){
      const id=row.id.split(':').at(-1)
      if(row.finding)alerts.push([id,(row.finding.status==='passed'?'Repair accepted':'Quality hold')+' · '+row.finding.hours+' h',row.finding.hours])
      if(row.material&&feed.records.get(row.material)?.status==='missing')alerts.push([id,feed.records.get(row.material).label+' missing',row.late||0])
      if(row.late>0&&(layer==='Delay'||row.material&&feed.records.get(row.material)?.status!=='missing'))alerts.push([id,plan.tasks.get(row.id).title+' · '+row.late+' min late',row.late,row.id])
    }
    const entries=alerts.filter(([id,label])=>layer==='Progress'&&!label.startsWith('Repair accepted')||layer==='Delay'&&label.endsWith('late')||layer==='Rework'&&label.endsWith(' h'))
    for(const [id,label,,task] of entries.sort((a,b)=>b[2]-a[2])){
      const b=element(list,'button',name(id)+' · '+label,()=>{selectedTask=task||'';select(id)})
      b.dataset.subject=id
      b.setAttribute('aria-pressed',String(subject===id&&(!task||task===selectedTask||!selectedTask&&task.startsWith('join:'))))
    }
    if(layer==='Progress'){
      element(list,'button','Ready work · 4L',()=>select('W-LT-04L')).dataset.subject='W-LT-04L'
      element(list,'button','Screen 7A',()=>select('IFE-7A')).dataset.subject='IFE-7A'
      element(list,'button','Missing evidence · 8L',()=>select('W-LT-08L')).dataset.subject='W-LT-08L'
    }
    if(!subject&&layer!=='Revisions')drawRankings()
    if(subject&&pathsFor(graph,subject).length){
      const flow=element(dock,'div','')
      drawDiagram(flow,graph,subject,options,select)
      const badge=flow.querySelector('[aria-pressed=true]')
      const scope=plan.scope.get(subject)
      if(badge&&scope){
        const states=[...scope].map(key=>results.get(key))
        const primary=states.find(r=>r.material&&r.fact?.status!=='accepted')||states.find(r=>r.finding)
        if(primary)badge.textContent+=' · '+primary.state
      }
    }
  }
  function drawRankings(){
    const groups=aggregate(plan,results,dimension)
    const head=element(dock,'div','')
    head.className='monitorTools'
    const choice=element(head,'select','')
    choice.setAttribute('aria-label','Group by')
    for(const key of ['row','side','zone','system'])choice.add(new Option('By '+key,key))
    choice.value=dimension
    choice.onchange=()=>{dimension=choice.value;region=null;draw()}
    const total=summarize(plan,results,plan.applicable)
    element(head,'strong',metric(layer,total))
    const table=element(dock,'table','')
    table.className='ranking'
    for(const summary of groups.sort((a,b)=>rank(layer,b)-rank(layer,a))){
      const tr=element(table,'tr','')
      const b=element(element(tr,'td',''),'button',summary.key,()=>{region=summary;draw()})
      b.setAttribute('aria-pressed',String(region?.key===summary.key))
      element(tr,'td',metric(layer,summary))
      element(tr,'td',summary.reported+' / '+summary.count+' reported')
    }
    if(region)region=groups.find(g=>g.key===region.key)
  }
  function drawComparison(){
    const revised=evaluate(comparison.plan,comparison.feed.records,comparison.feed.asOf)
    element(info,'h3','Configuration change · 7L')
    element(info,'p','Revision B uses a shielded data interface. The power path and seat mount are common to both builds.')
    for(const link of comparison.links){
      element(info,'p',name(link.source)+' → '+name(link.target)+' · '+link.interface)
    }
    element(info,'h3','Additional inspection')
    for(const id of comparison.added){
      element(info,'p',comparison.plan.tasks.get(id).title+' · '+revised.get(id).state)
      element(info,'p',comparison.plan.prerequisites.get(id)[0].why)
    }
    const check='check:data/ZONE-FL/SEB-7L'
    element(info,'p',comparison.plan.prerequisites.get(check)[0].why)
    for(const [label,store,work] of [['Build 001',feed,plan],['Build 002',comparison.feed,comparison.plan]]){
      const record=store.records.get('revision:IFE-7A')
      element(info,'h3',label+' · '+work.configuration)
      element(info,'p',record?record.serial+' · Installed '+record.installed:'No installation report')
      const state=evaluate(work,store.records,store.asOf)
      for(const id of work.scope.get('IFE-7A')){
        if(!id.includes('data/'))continue
        const row=state.get(id)
        element(info,'p',work.tasks.get(id).title+' · '+row.state+(row.fact?.finished?' · '+time(row.fact.finished):''))
      }
    }
  }
  function drawWork(){
    const report=feed.report
    element(info,'p',report.source+' · '+build.configuration+' · Revision '+report.revision)
    element(info,'p','Reported '+time(report.recorded)+' · '+(feed.receipt?'Received '+time(new Date(feed.receipt).toISOString()):'Bundled snapshot')+' · '+Math.max(0,Math.floor((Date.now()-Date.parse(report.observed))/60000))+' min old')
    if(!subject&&region){
      element(info,'h3',region.key)
      element(info,'p',metric(layer,region))
      const list=element(info,'div','')
      list.className='workList'
      for(const row of region.rows){
        const id=plan.locations.get(row.id).subject
        const btn=element(list,'button',plan.tasks.get(row.id).title+' · '+name(id)+' · '+row.state,()=>{selectedTask=row.id;select(id)})
        btn.dataset.subject=row.id
        btn.style.setProperty('--mark',colors[row.state])
      }
      return
    }
    if(!subject){
      element(info,'h3','Needs attention')
      element(info,'p','Select a flagged run to inspect the work, evidence and affected tasks. Ready work reflects modeled requirements only.')
      return
    }
    const scope=plan.scope.get(subject)
    if(!scope){
      element(info,'p','No plan modeled')
      return
    }
    const rows=[...scope].map(id=>results.get(id))
    const revision=feed.records.get('revision:'+subject)
    if(revision){
      element(info,'h3','Installation history')
      element(info,'p','Required '+revision.required+' · Installed '+revision.installed+' · '+revision.status)
      element(info,'p',revision.serial+(revision.previous?' · Replaced '+revision.previous:''))
    }
    const summary=summarize(plan,results,scope)
    if(['Quality','Labor','Rework'].includes(layer)){
      element(info,'p',metric(layer,summary))
      if(layer==='Labor')element(info,'p',summary.hours+' corrective person-hours recorded separately.')
    }
    const accepted=rows.filter(r=>r.state==='Accepted').length
    element(info,'h3',accepted+' / '+rows.length+' accepted · '+rows.filter(r=>r.fact).length+' reported')
    const list=document.createElement('div')
    list.className='workList'
    for(const row of rows){
      const title=plan.tasks.get(row.id).title
      const b=element(list,'button',title+' · '+row.state,()=>{selectedTask=row.id;draw();info.scrollTop=0})
      b.dataset.subject=row.id
      b.setAttribute('aria-pressed',String(selectedTask===row.id))
      b.style.setProperty('--mark',colors[row.state])
    }
    const chosen=rows.find(r=>r.id===selectedTask)||rows.find(r=>r.finding)||rows.find(r=>!r.fact)||rows.find(r=>r.material&&feed.records.get(r.material)?.status==='missing')||rows.find(r=>r.material&&r.fact?.status!=='accepted')||rows.find(r=>r.state==='Ready')||rows[0]
    element(info,'h3',plan.tasks.get(chosen.id).title+' · '+chosen.state)
    element(info,'code',chosen.id)
    if(chosen.fact)element(info,'p','Observed '+time(chosen.fact.observed)+(feed.stale(chosen.fact)?' · Stale':''))
    else element(info,'p','No task report received.')
    if(chosen.fact?.due)element(info,'p','Due '+time(chosen.fact.due)+' · '+chosen.late+' min late')
    if(chosen.fact?.finished)element(info,'p','Finished '+time(chosen.fact.finished))
    if(chosen.fact?.plannedHours!==undefined)element(info,'p',chosen.fact.bookedHours+' booked / '+chosen.fact.plannedHours+' planned person-hours')
    for(const gate of [...chosen.gates].sort((a,b)=>Number(a.met)-Number(b.met))){
      const evidence=feed.records.get(gate.id)
      const label=plan.tasks.get(gate.id)?.title||evidence?.label|| (gate.id.startsWith('finding:')?'Quality hold':gate.id)
      const row=element(info,'p',(gate.met===null?'? ':gate.met?'✓ ':'× ')+label+' · '+gate.reason)
      if(evidence)element(row,'small',' · '+time(evidence.observed)+(feed.stale(evidence)?' · Stale':''))
      if(evidence?.promised)element(row,'small',' · Promised '+time(evidence.promised)+' · '+evidence.status)
    }
    if(chosen.finding){
      const f=chosen.finding
      element(info,'h3',f.status==='passed'?'Repair accepted':'Closure held · Reinspection required')
      element(info,'p',f.detail+' · '+f.action+' · '+f.hours+' corrective person-hours · '+f.cycles+' cycle')
    }
    const affected=plan.affected(chosen.id).filter(id=>results.has(id)&&results.get(id).state!=='Accepted')
    if(affected.length){
      element(info,'h3','Dependent work')
      for(const id of affected)element(info,'p',plan.tasks.get(id).title+' · '+(results.get(id)?.late?'Overdue':'Awaiting prerequisite'))
    }
    element(info,'h3','Work package')
    info.append(list)
    const alternative=[...results.values()].find(r=>r.state==='Ready'&&!scope.has(r.id)&&r.id.startsWith('join:'))||[...results.values()].find(r=>r.state==='Ready'&&!scope.has(r.id))
    if(alternative){
      element(info,'h3','Other ready work')
      const id=alternative.id.split(':').at(-1)
      element(info,'button',plan.tasks.get(alternative.id).title+' · '+name(id),()=>{selectedTask=alternative.id;select(id)})
      element(info,'p','All modeled gates satisfied. Staffing and tools are outside this plan.')
    }
  }
  return {open,draw,color,get status(){return mode==='status'},get subject(){return subject},get lighting(){return lighting()},get device(){return device()},get isolated(){return isolated},get medium(){return options.medium}}
}
