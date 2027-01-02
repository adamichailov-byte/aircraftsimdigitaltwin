import {showOrder} from './precedence/view.mjs'
import {showRelationships} from './ontology/inspector.mjs'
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
    actions.reportChanged?.()
    refresh()
  }
  if(channel)channel.onmessage=event=>receive(event.data)
  function refresh(){
    if(!mode||dock.hidden)return
    const active=document.activeElement
    const focus=active?.dataset.subject||active?.textContent
    const parent=dock.contains(active)?dock:info.contains(active)?info:null
    const scroll=[dock.scrollTop,dock.scrollLeft,info.scrollTop,$('#inspector').scrollTop]
    draw()
    if(parent) [...parent.querySelectorAll('button')].find(b=>(b.dataset.subject||b.textContent)===focus)?.focus({preventScroll:true})
    ;[dock.scrollTop,dock.scrollLeft,info.scrollTop,$('#inspector').scrollTop]=scroll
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
    region=null
    $('#inspector').scrollTop=0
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
    const expanded=new Set([...document.querySelectorAll('#inspector details[open]')].map(d=>d.dataset.section))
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
    if(mode==='status'){
      drawStatus(toolbar,toggle)
      if(subject&&!comparing){
        const records=info.querySelector('[data-section^="records-"]')
        showRelationships(records||info,model,graph,subject,parts.has(subject)||model.psu.rows[subject]?'occurrence':'connection',{plan,feed})
      }
      for(const d of document.querySelectorAll('#inspector details'))if(expanded.has(d.dataset.section))d.open=true
      actions.paint()
      return
    }
    if(mode==='diagram'){
      const paths=pathsFor(graph,subject)
      if(paths.length>1) for(const [id,label] of [['both',paths.length===2?'Both':'All paths'],...paths.map(p=>[p.type,labels[p.type]])]){
        toggle(label,options.medium===id,()=>{options.medium=id;draw()})
      }
      if(paths.some(p=>p.count>1)) toggle('Branches',options.expand,()=>{options.expand=!options.expand;draw()})
      if(subject)toggle('Isolate',isolated,()=>{isolated=!isolated;draw()})
      if(subject)element(toolbar,'button','Fit',()=>{actions.fit();dock.scrollLeft=0})
      if(subject)element(toolbar,'button','Overview',()=>select(''))
      else element(toolbar,'span','Choose a system or trace an example below.')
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
    if(!subject){actions.paint();return}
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
    if(subject){
      const work=plan.scope.get(subject)
      if(work){
        const results=evaluate(plan,feed.records,feed.asOf)
        const blocked=[...work].filter(id=>results.get(id).state==='Blocked').length
        element(info,'p',blocked+' blocked · '+work.size+' applicable tasks')
      }
    }
    showRelationships(info,model,graph,subject,item?'connection':'occurrence')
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
  function fold(parent,label,key){
    const d=element(parent,'details','')
    d.dataset.section=key
    element(d,'summary',label)
    return d
  }
  const captions={Accepted:'Complete',Active:'In progress',Ready:'Ready to start',Blocked:'On hold',Unknown:'No update'}
  function drawStatus(toolbar,toggle){
    results=evaluate(plan,feed.records,feed.asOf)
    const rows=[...results.values()]
    const total=summarize(plan,results,plan.applicable)
    const data=fold(toolbar,feed.receipt?'Test report'+(feed.stale()?' · Stale':''):'Sample report','report')
    data.className='source'
    if(warning||feed.gap)element(dock,'p',feed.gap?'Missing updates. Import a new snapshot.':warning).className='warning'
    const tabs=element(dock,'div','')
    tabs.hidden=!!(subject||region)
    tabs.className='statusTabs'
    const descriptions={
      Progress:total.accepted+' of '+total.count+' tasks complete',
      Delay:total.overdue+' overdue · '+total.historical+' finished late',
      Rework:total.open+' open repairs · '+total.hours+' hours of rework',
      Quality:total.affected+' of '+total.inspected+' inspected runs needed repair',
      Labor:total.booked+' hours logged · '+total.planned+' planned',
      Revisions:'Design mismatches · '+revisions().filter(r=>r.required!==r.installed).length
    }
    for(const key of Object.keys(descriptions)){
      const b=toggle(key,!comparing&&key===layer,()=>{
        layer=key
        region=null
        if(subject||comparing)select('')
        else draw()
        dock.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
      })
      tabs.append(b)
    }
    if(subject||region||comparing){
      element(dock,'button','‹ Aircraft overview',()=>select('')).className='overviewLink'
      element(info,'h2',region?areaName(region.key):name(subject))
      if(comparing)drawComparison()
      else if(region)drawRegion()
      else {
        const actionsRow=element(info,'div','')
        actionsRow.className='row'
        element(actionsRow,'button','Focus',actions.focus)
        if(pathsFor(graph,subject).length)element(actionsRow,'button','Diagram',()=>actions.switch('diagram'))
        drawWork()
      }
    }else{
      const heading=element(dock,'h2',descriptions[layer])
      heading.className='layerSummary'
      if(layer==='Progress'){
        const progress=element(dock,'progress','')
        progress.max=total.count
        progress.value=total.accepted
        progress.setAttribute('aria-label','Completed tasks')
      }
      const legends={
        Progress:Object.fromEntries(Object.entries(colors).map(([k,v])=>[captions[k],v])),
        Delay:{Late:'#ffb34f','No recorded delay':'#818b9b'},
        Rework:{'On hold':'#ff7e91',Resolved:'#c7a1ff','No repair recorded':'#818b9b'},
        Quality:{'Needed repair':'#ff9874',Inspected:'#79e4c5','No inspection':'#818b9b'},
        Labor:{'Over plan':'#ff9874','Within plan':'#79e4c5','No hours logged':'#818b9b'},
        Revisions:{Mismatch:'#ff9874',Replacement:'#c7a1ff',Matches:'#79e4c5',Unknown:'#818b9b'}
      }
      const legend=element(dock,'div','')
      legend.className='legend'
      for(const [label,color] of Object.entries(legends[layer]))element(legend,'span',label).style.setProperty('--mark',color)
      const prompts={Progress:'What needs attention?',Delay:'Which tasks ran late?',Rework:'Which repairs need review?',
        Quality:'Which inspections found issues?',Labor:'Where did hours go?',Revisions:'Which parts changed?'}
      element(dock,'h3',prompts[layer])
      const examples=[]
      if(layer==='Revisions'){
        for(const r of revisions())examples.push([r.id.slice(9),r.required!==r.installed?'Needs '+r.required+' · Installed '+r.installed:r.status])
      }else for(const row of rows){
        const id=row.id.split(':').at(-1)
        const supply=feed.records.get(row.material)
        if(layer==='Progress'&&supply?.status==='missing')examples.push([id,supply.label+' missing',row.id])
        if(row.finding&&(['Quality','Rework'].includes(layer)||layer==='Progress'&&row.finding.status!=='passed'))
          examples.push([id,row.finding.status==='passed'?'Repair accepted':'Needs reinspection',row.id])
        if(layer==='Delay'&&row.late>0)examples.push([id,row.late+' min late',row.id,row.late])
        if(layer==='Labor'&&row.fact?.bookedHours!=null&&row.fact?.plannedHours!=null)
          examples.push([id,row.fact.bookedHours+' h of '+row.fact.plannedHours+' h planned',row.id,row.fact.bookedHours-row.fact.plannedHours])
      }
      examples.sort((a,b)=>(b[3]||0)-(a[3]||0))
      // Keep the overview to the largest overruns. Every task remains in its area.
      if(layer==='Labor')examples.splice(3)
      if(layer==='Progress')examples.push(['W-LT-04L','View tasks'],['IFE-7A','View screen'],['W-LT-08L','View tasks'])
      if(!examples.length)element(dock,'p','No examples in this report. Choose a part on the aircraft.')
      const list=element(dock,'div','')
      list.className='examples'
      const title=id=>name(id).replace(/^data · /,'Data cable to ').replace(/^power · /,'Power cable to ')
      function choose([id,,task]){
        selectedTask=task||''
        select(id)
      }
      for(const example of examples.slice(0,3)){
        const [id,label]=example
        const b=element(list,'button','',()=>choose(example))
        element(b,'strong',title(id))
        element(b,'small',label)
        b.dataset.subject=id
      }
      if(examples.length>3){
        const picker=element(dock,'select','')
        picker.className='partPicker'
        picker.setAttribute('aria-label','Browse '+layer.toLowerCase()+' examples')
        picker.add(new Option('Browse all '+examples.length+' examples',''))
        examples.forEach(([id,label,task],i)=>{
          const option=new Option(title(id)+' · '+(task&&layer==='Labor'?plan.tasks.get(task).title+' · ':'')+label,i)
          option.dataset.subject=id
          picker.add(option)
        })
        picker.onchange=()=>{if(picker.value!=='')choose(examples[Number(picker.value)])}
      }
      const compare=fold(dock,layer==='Revisions'?'Build comparison':'Compare areas or builds','areas')
      element(compare,'button','Compare builds',()=>{select('IFE-7A');comparing=true;draw()}).className='compare'
      if(layer!=='Revisions')drawRankings(compare)
    }
    const report=feed.report
    element(data,'strong',report.source+' · '+build.configuration+' · Revision '+report.revision)
    element(data,'p','Last observation · '+time(report.observed))
    if(feed.receipt)element(data,'p','Received · '+time(new Date(feed.receipt).toISOString()))
    element(data,'p',rows.filter(r=>r.state==='Ready').length+' ready · '+rows.filter(r=>r.state==='Blocked').length+' blocked · '+total.reported+' reported')
    const file=element(data,'input','')
    file.type='file'
    file.hidden=true
    file.accept='.json'
    file.onchange=async()=>{
      try{receive(JSON.parse(await file.files[0].text()))}
      catch{warning='Cannot read this report';refresh()}
    }
    element(data,'button','Import report (.json)',()=>file.click())
  }
  const areaName=key=>({L:'Left side',R:'Right side'})[key]||key
  function areaMetric(summary){
    if(layer==='Quality'&&summary.inspected)return summary.affected+' of '+summary.inspected+' needed repair'
    if(layer==='Progress')return summary.accepted+' of '+summary.count+' complete'
    if(layer==='Labor'&&summary.laborCount)return summary.booked+' h logged · '+summary.planned+' planned'
    return metric(layer,summary)
  }
  function drawRankings(parent){
    const groups=aggregate(plan,results,dimension)
    const choice=element(parent,'select','')
    choice.setAttribute('aria-label','Group by')
    for(const key of ['row','side','zone','system'])choice.add(new Option('By '+key,key))
    choice.value=dimension
    choice.onchange=()=>{dimension=choice.value;draw();dock.querySelector('[aria-label="Group by"]').focus()}
    const table=element(parent,'table','')
    table.className='ranking'
    for(const summary of groups.sort((a,b)=>rank(layer,b)-rank(layer,a))){
      const tr=element(table,'tr','')
      element(element(tr,'td',''),'button',areaName(summary.key),()=>{region=summary;draw();$('#inspector').scrollTop=0})
      element(tr,'td',areaMetric(summary))
    }
  }
  function drawRegion(){
    region=aggregate(plan,results,dimension).find(g=>g.key===region.key)
    element(info,'p',areaMetric(region))
    const relevant=row=>{
      if(layer==='Quality'||layer==='Rework')return !!row.finding
      if(layer==='Delay')return row.late>0
      if(layer==='Labor')return row.fact?.bookedHours>row.fact?.plannedHours
      return row.state==='Blocked'
    }
    const highlights=region.rows.filter(relevant).slice(0,3)
    if(!highlights.length)element(info,'p','No flagged tasks in this area.')
    let list=element(info,'div','')
    list.className='workList'
    const rest=region.rows.filter(row=>!highlights.includes(row))
    for(const row of [...highlights,...rest]){
      if(row===rest[0]){
        list=element(fold(info,'Other tasks ('+rest.length+')','area-'+region.key),'div','')
        list.className='workList'
      }
      const id=plan.locations.get(row.id).subject
      const status=row.finding?(row.finding.status==='passed'?'Repair accepted':'Needs reinspection'):captions[row.state]
      const btn=element(list,'button',plan.tasks.get(row.id).title+' · '+name(id)+' · '+status,()=>{selectedTask=row.id;select(id)})
      btn.dataset.subject=row.id
      btn.style.setProperty('--mark',colors[row.state])
    }
  }
  function drawComparison(){
    const revised=evaluate(comparison.plan,comparison.feed.records,comparison.feed.asOf)
    element(info,'h3','Build A and build B')
    element(info,'p','Both screens use the same power and seat mount. Build B adds a shielded data cable.')
    element(info,'p','Build B checks the shield after connection and before the network check.')
    const details=fold(info,'Compare screen records','builds')
    for(const link of comparison.links){
      element(details,'p',name(link.source)+' → '+name(link.target)+' · '+link.interface)
    }
    element(details,'h3','Additional inspection')
    for(const id of comparison.added){
      element(details,'p',comparison.plan.tasks.get(id).title+' · '+revised.get(id).state)
      element(details,'p',comparison.plan.prerequisites.get(id)[0].why)
    }
    const check='check:data/ZONE-FL/SEB-7L'
    element(details,'p',comparison.plan.prerequisites.get(check)[0].why)
    showOrder(info,model,comparison.plan,comparison.feed,revised.get(check))
    for(const [label,store,work] of [['Build 001',feed,plan],['Build 002',comparison.feed,comparison.plan]]){
      const record=store.records.get('revision:IFE-7A')
      element(details,'h3',label+' · '+work.configuration)
      element(details,'p',record?record.serial+' · Installed '+record.installed:'No installation report')
      const state=evaluate(work,store.records,store.asOf)
      for(const id of work.scope.get('IFE-7A')){
        if(!id.includes('data/'))continue
        const row=state.get(id)
        element(details,'p',work.tasks.get(id).title+' · '+row.state+(row.fact?.finished?' · '+time(row.fact.finished):''))
      }
    }
  }
  function drawWork(){
    const scope=plan.scope.get(subject)
    if(!scope){
      element(info,'p','This part has no sample tasks. Choose another part on the aircraft.')
      return
    }
    const rows=[...scope].map(id=>results.get(id))
    const priority=layer==='Delay'?rows.find(r=>r.late>0):layer==='Labor'?rows.find(r=>r.fact?.bookedHours>r.fact?.plannedHours):null
    const chosen=rows.find(r=>r.id===selectedTask)||priority||rows.find(r=>r.finding)||rows.find(r=>r.material&&feed.records.get(r.material)?.status==='missing')||rows.find(r=>!r.fact)||rows.find(r=>r.state==='Blocked')||rows.find(r=>r.state==='Active')||rows.find(r=>r.state==='Ready')||rows[0]
    const revision=feed.records.get('revision:'+subject)
    if(revision){
      element(info,'p','Required '+revision.required+' · Installed '+revision.installed+' · '+revision.status)
    }
    if(!chosen){element(info,'p','No tasks for this part.');return}
    const state=element(info,'h3',captions[chosen.state])
    state.style.setProperty('--mark',colors[chosen.state])
    state.className='taskState'
    element(info,'strong',plan.tasks.get(chosen.id).title)
    const supply=feed.records.get(chosen.material)
    const missing=chosen.gates.find(g=>!g.met)
    const f=chosen.finding
    let message={
      Accepted:'This step is complete.',
      Active:'Work has started on this step.',
      Ready:'All requirements are met. This step can start.',
      Unknown:'No task report received.',
      Blocked:'Waiting for an earlier step.'
    }[chosen.state]
    if(f)message=(f.status==='passed'?'Repair accepted. ':'Reinspection needed. ')+f.detail+' · '+f.action
    else if(supply?.status==='missing')message='Waiting for '+supply.label+'.'
    else if(missing&&chosen.fact)message='Waiting for '+(plan.tasks.get(missing.id)?.title||'a status update')+'.'
    if(feed.gap||feed.receipt&&chosen.fact&&feed.stale(chosen.fact)){
      state.textContent='Last report · '+chosen.state
      const warning=feed.gap?'Missing updates. Import a full snapshot.':'This report is stale. Check for a new update.'
      message=chosen.state==='Ready'?warning:message+' '+warning
    }
    element(info,'p',message).className='taskReason'
    if(chosen.late>0&&layer==='Delay')element(info,'p',chosen.late+' minutes late')
    if(layer==='Labor'&&chosen.fact?.bookedHours!=null)element(info,'p',chosen.fact.bookedHours+' hours logged · '+chosen.fact.plannedHours+' planned')
    showOrder(info,model,plan,feed,chosen)
    const tasks=fold(info,'All tasks ('+rows.length+')','tasks-'+subject)
    const list=element(tasks,'div','')
    list.className='workList'
    for(const row of rows){
      const b=element(list,'button',plan.tasks.get(row.id).title+' · '+captions[row.state],()=>{
        selectedTask=row.id
        actions.taskSelected?.(row.id)
        draw()
        $('#inspector').scrollTop=0
        info.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
      })
      b.dataset.subject=row.id
      b.setAttribute('aria-pressed',String(chosen.id===row.id))
      b.style.setProperty('--mark',colors[row.state])
    }
    const details=fold(info,'Report details','records-'+subject)
    element(details,'code',subject)
    element(details,'p',chosen.id)
    if(revision)element(details,'p',revision.serial+(revision.previous?' · Replaced '+revision.previous:''))
    if(chosen.fact)element(details,'p','Observed '+time(chosen.fact.observed)+(feed.stale(chosen.fact)?' · Stale':''))
    else element(details,'p','No task report received.')
    if(chosen.fact?.due)element(details,'p','Due '+time(chosen.fact.due)+' · '+chosen.late+' min late')
    if(chosen.fact?.finished)element(details,'p','Finished '+time(chosen.fact.finished))
    if(chosen.fact?.plannedHours!==undefined)element(details,'p',chosen.fact.bookedHours+' booked / '+chosen.fact.plannedHours+' planned person-hours')
    for(const gate of chosen.gates){
      const evidence=feed.records.get(gate.id)
      if(evidence?.promised)element(details,'p','Material expected · '+time(evidence.promised))
    }
    if(chosen.finding){
      const f=chosen.finding
      element(details,'h3',f.status==='passed'?'Repair accepted':'Closure held · Reinspection required')
      element(details,'p',f.detail+' · '+f.action+' · '+f.hours+' corrective person-hours · '+f.cycles+' cycle')
    }
    const affected=plan.affected(chosen.id).filter(id=>results.has(id)&&results.get(id).state!=='Accepted')
    if(affected.length){
      const dependent=fold(details,'Later tasks ('+affected.length+')','dependent-'+chosen.id)
      for(const id of affected)element(dependent,'p',plan.tasks.get(id).title+' · '+captions[results.get(id).state])
    }
  }
  return {plan,feed,open,draw,color,progress(){layer='Progress';draw()},example(){selectedTask='join:W-LT-07L';select('W-LT-07L')},get status(){return mode==='status'},get subject(){return subject},get lighting(){return lighting()},get device(){return device()},get isolated(){return isolated},get medium(){return options.medium}}
}
