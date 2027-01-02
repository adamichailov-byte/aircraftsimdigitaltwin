import {designFor} from './design.mjs'
import {observations} from './work.mjs'

const words=value=>value.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase()
const number=value=>value.toLocaleString('en-US')
const pageSize=50

export function ontologyBrowser(model,graph,{plan,feed},showModel,onSelect){
  const root=document.querySelector('#knowledge')
  const find=selector=>root.querySelector(selector)
  const search=find('input'),filter=find('select'),body=find('tbody')
  const stack=[]
  let design,index,records,links,selected
  let state

  function button(title,action){
    const control=document.createElement('button')
    control.textContent=title
    control.onclick=action
    return control
  }
  function visit(key){
    onSelect?.(index.entity(key))
    stack.push({...state,scroll:find('.records').scrollTop})
    display({key,page:0})
    find('h2').focus()
  }
  function entry(node,includeType=true){
    const link=button(node.title,()=>visit(node.key))
    const detail=document.createElement('small')
    detail.textContent=[includeType?words(node.type):'',node.id===node.title?'':node.id].filter(Boolean).join(' · ')
    link.append(detail)
    return link
  }
  function page(){
    const query=search.value.trim().toLowerCase()
    const rows=state.rows.filter(row=>(!filter.value||row.type===filter.value)&&row.text.includes(query))
    const start=state.page*pageSize,end=Math.min(start+pageSize,rows.length)
    body.replaceChildren()
    for(const row of rows.slice(start,end)){
      const tr=body.insertRow()
      if(!state.key)tr.insertCell().append(entry(row.from,!!row.to))
      tr.insertCell().textContent=words(row.type)
      const last=tr.insertCell()
      if(row.to)last.append(entry(row.to))
      else last.append(button(number(row.count)+' connections',()=>visit(row.from.key)))
    }
    if(!rows.length){
      const cell=body.insertRow().insertCell()
      cell.colSpan=state.key?2:3
      cell.textContent=state.rows.length?'No matches. Try a different name or clear the filter.':'No recorded connections.'
    }
    find('output').textContent=rows.length?number(start+1)+'–'+number(end)+' of '+number(rows.length):'0 results'
    find('.prev').disabled=!start
    find('.next').disabled=end===rows.length
    find('.records').scrollTop=0
  }
  function relation(from,type,to){
    return {from,type,to,text:[from.title,from.id,words(type),to.title,to.id].join(' ').toLowerCase()}
  }
  function display(next){
    state=next
    const subject=index.entity(state.key)
    const actions=find('.recordActions')
    actions.replaceChildren()
    if(subject){
      const priority=link=>['task','observation','representation'].includes(link.to.type)?1:0
      actions.append(button('‹ Back',()=>display(stack.pop())))
      const part=model.nodes[subject.id]
      if(subject.type==='occurrence'&&part&&!part.system&&part.source!=='fuselageStructure.xml')
        actions.append(button('Show in 3D',()=>showModel(part.id)))
      state.rows=index.neighbors(subject.key).map(link=>relation(subject,link.label,index.entity(link.target)))
        .sort((a,b)=>priority(a)-priority(b)||a.type.localeCompare(b.type)||a.to.title.localeCompare(b.to.title))
    }else{
      state.rows=state.links?links:records
      if(selected)actions.append(button('Inspect '+selected.title,()=>visit(selected.key)))
    }
    find('h2').textContent=subject?.title||'Aircraft ontology'
    find('.recordMeta').textContent=subject?
      [words(subject.type),subject.id,number(state.rows.length)+' connections'].join(' · '):
      design.design+' · '+number(records.length)+' records · '+number(links.length)+' relationships'
    find('.allRecords').setAttribute('aria-pressed',!subject&&!state.links)
    find('.allLinks').setAttribute('aria-pressed',!!state.links)
    const list=!subject&&!state.links
    const headings=subject?['Relationship','Connected record']:list?['Record','Type','Connections']:['From','Relationship','To']
    root.classList.toggle('inspecting',!!subject)
    find('thead tr').replaceChildren(...headings.map(title=>{
      const th=document.createElement('th')
      th.textContent=title
      return th
    }))
    search.placeholder=subject?'Search connections':list?'Search by name, ID or type':'Search either end or relationship'
    search.value=state.query||''
    filter.replaceChildren(new Option(list?'All types':'All relationships',''))
    const types=new Set(state.rows.map(row=>row.type))
    for(const type of [...types].sort())filter.add(new Option(words(type),type))
    filter.value=state.filter||''
    page()
    find('.records').scrollTop=state.scroll||0
  }
  function overview(showLinks){
    stack.length=0
    display({links:showLinks,page:0})
  }
  find('.allRecords').onclick=()=>overview(false)
  find('.allLinks').onclick=()=>overview(true)
  find('.prev').onclick=()=>{state.page--;page()}
  find('.next').onclick=()=>{state.page++;page()}
  search.oninput=filter.onchange=()=>{
    state.query=search.value
    state.filter=filter.value
    state.page=0
    page()
  }
  return function open(id,focus=false,type='occurrence'){
    design=designFor(model,plan.configuration,graph,plan)
    index=observations(design,plan,feed).index
    const nodes=[...design.entities(),...index.entities()]
    records=nodes.map(from=>({
      from,type:from.type,count:index.neighbors(from.key).length,
      text:[from.title,from.id,words(from.type)].join(' ').toLowerCase()
    }))
    const priority=node=>node.type==='occurrence'?0:1
    records.sort((a,b)=>priority(a.from)-priority(b.from)||a.from.title.localeCompare(b.from.title,'en'))
    links=[...design.assertions(),...index.assertions()].map(link=>
      relation(index.entity(link.subject),link.term,index.entity(link.object)))
    selected=nodes.find(node=>node.id===id&&node.type===type)
    overview(false)
    if(focus&&selected)visit(selected.key)
  }
}
