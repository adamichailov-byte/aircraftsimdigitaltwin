import {layers as routeLayers,media} from './systemGraph.mjs'
import {catalog} from './catalog.js'
import * as T from 'three'
const $=s=>document.querySelector(s)
const all=s=>document.querySelectorAll(s)
const narrow=()=>innerWidth<=1100
export function interfaceControls(model,explorer,cam,controls,app){
 const {systems,assemblies,children,entries,search}=catalog(model,explorer.graph)
 const {geometry}=explorer
 const state=geometry.state
 const parts=$('#explorer'),inspector=$('#inspector'),input=$('#search'),tree=$('#tree')
 const tray=$('#connections'),info=$('#info'),menu=$('#viewbar')
 const history=[]
 const browse=$('#browse')
 let presenting=false
 let browser='Systems',path=[],context=null,changing=false
 const manufacturing=()=>app.space==='manufacturing'
 let category=null,active='',previous=null,popup=null,query='',restoring=false
 const overview=()=>app.mode==='systems'&&!explorer.id
 const key=()=>app.mode==='systems'?explorer.component:app.current
 function panel(el,on){
   el.classList.toggle('open',on)
   $('#partsButton').setAttribute('aria-expanded',parts.classList.contains('open'))
   if(on&&narrow()){
     const other=el===parts?inspector:parts
     other.classList.remove('open')
     if(el===inspector)$('#partsButton').setAttribute('aria-expanded','false')
   }
   if(el===parts&&on){
     input.focus()
     if(narrow()&&app.monitoring){
       tray.hidden=false
       tray.textContent=app.mode==='status'?'Show status':'Details'
     }
   }
   frameSpace()
 }
 function frameSpace(){
   const w=innerWidth,h=innerHeight
   const left=parts.matches('.open')&&parts.offsetWidth?parts.getBoundingClientRect().right:0
   const right=inspector.matches('.open')&&inspector.offsetWidth?w-inspector.getBoundingClientRect().left:0
   const mobile=w<=760&&h>520
   const bottom=mobile&&(left||right)?h-(left?parts:inspector).getBoundingClientRect().top:0
   const dx=mobile?0:(left-right)/2
   let dy=mobile?-bottom*.39:-h*.035
   const factor=mobile?1:Math.min(1,Math.max(.34,(w-left-right-32)/w))
   let scale=mobile&&bottom?.85:left||right?factor:1
   const map=app.monitoring?$('#atlasDock'):$('#systemMap')
   if((app.mode==='diagram'||app.mode==='systems'&&explorer.id)&&map.offsetHeight){
     const room=map.getBoundingClientRect().top
     const top=h<520?48:78
     dy=(top+room-h)/2
     scale=Math.min(scale,Math.max(.24,(room-top-16)/(.71*h)))
   }
   cam.setViewOffset(w,h,(w-w/scale)/2-dx/scale,(h-h/scale)/2-dy/scale,w/scale,h/scale)
   app.redraw()
 }
 function pop(el){
   menu.classList.remove('open')
   for(const q of ['#options','#layerList','#sliceTools'])$(q).hidden=true
   if(el===popup)el=null
   popup=el
   if(el===menu)menu.classList.add('open')
   else if(el)el.hidden=false
   for(const [b,target] of [['#viewMenu',menu],['#more',$('#options')],['#layerButton',$('#layerList')]])$(b).setAttribute('aria-expanded',String(el===target))
 }
 function button(parent,label,fn){
   const b=document.createElement('button')
   b.textContent=label;b.onclick=fn;parent.append(b)
   return b
 }
 function snapshot(){
   return {systems:new Set(state.systems),mode:app.mode,id:app.mode==='systems'?explorer.id:app.current,component:key(),group:category,
     camera:cam.position.clone(),target:controls.target.clone(),scroll:tree.scrollTop,
     systemView:explorer.snapshot(),
     browser,path:[...path],query,context,spread:$('#spread').value,paths:document.body.classList.contains('paths')}
 }
 function remember(){
   if(!restoring&&previous)history.push(snapshot())
   if(history.length>40)history.shift()
 }
 function choose(item){
   remember()
   state.isolate=null
   category=null
   state.hidden.delete(item.id)
   present(item)
 }
 function present(item){
   changing=true
   context=null
   const node=model.nodes[item.id]
   const host=item.host||item.row?.host||item.pair
   if(app.monitoring)app.select(item.id,true)
   else if(app.mode==='systems'&&(item.namespace!=='engineering'||item.id==='PDU')){
     if(item.namespace==='layer'){
       const screen=Object.values(model.systems.devices).find(n=>n.host===item.host&&n.id.startsWith('IFE-'))
       explorer.select(screen.id,true)
       explorer.select('part:'+item.part)
     }else if(item.namespace==='fitting')explorer.select(item.row?.id||item.id,false,item.id)
     else explorer.select(item.id)
   }else if(app.mode==='systems'&&node?.system){
     app.setMode('electrical')
     app.select(item.id)
   }else if(app.space==='engineering'&&node&&!node.system){
     app.select(item.id)
   }else if(app.space==='engineering'&&model.nodes[host]){
     if(app.mode==='structure')app.setMode('orbit')
     app.select(host)
     context=item
   }else if(app.mode!=='systems'&&app.space!=='engineering'&&node?.system){
     app.select(item.id)
   }else{
     context=item
     app.preview(item.id)
   }
   changing=false
   presenting=true
   sync()
   presenting=false
 }
 function navigate(change){
   const mode=app.mode
   const item=context||entries.get(active)
   if(app.monitoring)remember()
   changing=true
   change()
   changing=false
   if(app.monitoring){
     context=null
     sync()
     return
   }
   if(mode===app.mode)return
   if((mode==='status'||mode==='diagram')&&app.mode==='manufacturing'){
     context=null
     sync()
     return
   }
   const structure=item?.category.index===6
   const compatible=app.mode==='structure'?structure:!structure
   const defaultSeat=item?.kind==='Seats'&&!history.length&&app.space!=='engineering'
   if(item&&compatible&&!defaultSeat&&!(app.mode==='systems'&&item.namespace==='engineering')){
     present(item)
   }else{
     context=null
     if(app.mode==='systems'&&item)explorer.select('')
     sync()
   }
 }
 function system(key){
   if(!key&&app.mode==='systems'&&!state.systems.size)return
   remember()
   changing=true
   if(key==='all'){
     if(state.systems.size===systems.length)state.systems.clear()
     else for(const system of systems)state.systems.add(system.key)
   }else if(!key)state.systems.clear()
   else if(state.systems.has(key))state.systems.delete(key)
   else state.systems.add(key)
   state.isolate=null
   category=null
   context=null
   if(app.mode!=='systems')app.setMode('systems')
   if(explorer.id)explorer.select('')
   changing=false
   sync()
 }
 function group(g){
   if(g){
     path.push({group:g,scroll:tree.scrollTop})
     category=g
   }else{
     const old=path.pop()
     category=path.at(-1)?.group||null
     treeList()
     tree.scrollTop=old?.scroll||0
   }
   state.isolate=null
   if(overview())geometry.highlight(category?.members.map(n=>n.id)||[])
   else app.highlight(category?.members.map(n=>n.id)||[])
   app.redraw()
   if(g){treeList();tree.scrollTop=0}
 }
 function member(parent,n){
   const b=button(parent,'',()=>choose(n))
   b.className='member'
   b.dataset.id=n.id;b.title=n.id
   if(n.namespace==='air'||n.namespace==='device')b.dataset.device=n.id
   if(n.namespace==='fitting'||n.namespace==='psu')b.dataset.psu=n.id
   b.innerHTML='<span>'+n.title+'</span><small>'+n.id+'</small>'
   b.classList.toggle('active',active===n.id)
   b.onpointerenter=()=>{if(overview()){geometry.hover(n.id);app.redraw()}}
   b.onpointerleave=()=>{geometry.hover(null);app.redraw()}
 }
 function treeList(){
   const scroll=tree.scrollTop
   tree.replaceChildren()
   $('#clear').hidden=!query
   const matches=query?search(query):null
   const group=path.at(-1)?.group
   const tasks=browser==='Tasks'
   $('#treeContext').textContent=matches?matches.length+' results':group?group.members.length+' parts':''
   for(const b of browse.children){
     b.hidden=b.textContent==='Tasks'&&!manufacturing()
     b.setAttribute('aria-pressed',String(b.textContent===browser))
   }
   if(matches){
     if(!matches.length)tree.textContent='No matching parts. Try a seat, system or ID.'
     if(/^\d+[A-D]$/i.test(query)){
       const sections=new Map()
       for(const n of matches){
         const title=n.namespace==='psu'||n.kind==='Seats'?'Assemblies':
           n.seat&&(n.namespace==='fitting'||n.namespace==='air')?'Passenger services':n.category.title
         if(!sections.has(title))sections.set(title,[])
         sections.get(title).push(n)
       }
       const preferred=['Assemblies','Passenger services','Entertainment and USB power']
       for(const title of [...preferred,...sections.keys()].filter((s,i,a)=>a.indexOf(s)===i&&sections.has(s))){
         const list=sections.get(title)
         const heading=document.createElement('h3')
         heading.textContent=title
         tree.append(heading)
         for(const n of list)member(tree,n)
       }
     }else for(const item of matches)member(tree,item)
   }else if(tasks){
     const lists=Object.entries(model.manufacturing.plans)
     const filters=document.createElement('select')
     filters.setAttribute('aria-label','Filter installation work')
     for(const name of ['All parts','Planned','Ready','Installed','Connected'])filters.add(new Option(name))
     filters.value=taskFilter
     filters.onchange=()=>{taskFilter=filters.value;treeList()}
     if(app.mode==='progress')tree.append(filters)
     for(const [id,plans] of lists){
       const item=entries.get(id)
       if(!item)continue
       const status=app.status(id)
       if(app.mode==='progress'&&taskFilter!=='All parts'&&status!==taskFilter.toLowerCase())continue
       const section=document.createElement('details')
       section.open=id===app.current
       section.innerHTML='<summary>'+item.title+'<small>'+status+'</small></summary>'
       member(section,item)
       if(app.mode==='manufacturing')for(const key of plans){
         button(section,model.manufacturing.tasks[key].title,()=>{choose(item);app.operation(key);sync()})
       }
       tree.append(section)
     }
   }else{
     const groups=group?children(group):browser==='Systems'?systems:assemblies
     if(group){
       button(tree,'‹ '+(path.at(-2)?.group.title||'All '+browser.toLowerCase()),()=>groupBack())
       const desc=document.createElement('div')
       desc.className='groupInfo'
       desc.innerHTML='<strong>'+group.title+'</strong>'+(group.role||'')
       tree.append(desc)
       if(overview()){
         const actions=document.createElement('div')
         actions.className='groupActions'
         button(actions,'Fit',app.fit)
         button(actions,state.isolate?'Show all':'Isolate',()=>{
           state.isolate=state.isolate?null:new Set(group.members.map(n=>n.id))
           updateSection()
           treeList()
         })
         desc.append(actions)
       }
     }
     for(const g of groups){
       const b=button(tree,'',()=>openGroup(g))
       b.className='category'
       b.style.setProperty('--dot',g.color)
       b.innerHTML='<i></i>'+g.title+'<small>'+g.members.length+'</small>'
     }
     if(!groups.length&&group)for(const item of group.members)member(tree,item)
     if(!group&&browser==='Systems')button(tree,'Passenger service units ›',()=>{browser='Assemblies';openGroup(assemblies[0])})
   }
   tree.scrollTop=scroll
 }
 let taskFilter='All parts'
 const openGroup=group
 const groupBack=()=>group(null)
 for(const b of browse.children)b.onclick=()=>{
   browser=b.textContent
   path=[]
   category=null
   state.isolate=null
   if(overview())geometry.highlight([])
   else app.highlight([])
   treeList()
   tree.scrollTop=0
 }
 function showPaths(on){
   document.body.classList.toggle('paths',on)
   const label=app.mode==='manufacturing'?'Task order':app.mode==='progress'?'Light map':'Connections'
   tray.textContent=on?'Close '+label.toLowerCase():label
   tray.setAttribute('aria-expanded',String(on))
   frameSpace()
 }
 function sync(){
   if(changing)return
   if(context&&previous?.component!==key()&&!restoring&&!presenting)context=null
   const id=context?.id||key()
   const item=entries.get(id)
   if(!manufacturing()&&browser==='Tasks')browser='Systems'
   active=id
   controls.maxPolarAngle=app.mode==='systems'&&explorer.isPSU?Math.PI:Math.PI*.92
   const activeSystems=systems.filter(g=>state.systems.has(g.key))
   const count=activeSystems.length
   const combined=count===systems.length
   for(const b of all('#subnav [data-mode="systems"]')){
     const key=b.dataset.focus
     const on=app.mode==='systems'&&(!key?!count:key==='all'?combined:state.systems.has(key))
     b.classList.toggle('active',on)
     if(key)b.setAttribute('aria-checked',key==='all'&&count&&!combined?'mixed':String(on))
     else b.setAttribute('aria-pressed',String(on))
   }
   const label=$('#viewMenu')
   const view=app.mode==='systems'&&count?
     (combined?'All systems':count===1?activeSystems[0].title:count+' systems'):
     $('#subnav .tabgroup.active button.active').textContent
   label.innerHTML='<strong>'+$('#workspace .active').textContent+'</strong><small>'+view+'</small>'
   $('#sectionTools').hidden=!overview()
   $('#layerButton').hidden=false
   $('#frame').hidden=false
   $('#viewTools #cameraTools').hidden=app.mode==='systems'
   $('#viewTools #passengerTools').hidden=app.mode!=='systems'
   $('#viewTools').classList.toggle('local',!overview())
   $('#back').hidden=!history.length&&!narrow()
   if(app.monitoring){
     showPaths(false)
     $('#caption').classList.remove('focused')
     const status=app.mode==='status'
     if(status)$('#back').hidden=true
     panel(inspector,status||!!active)
     tray.hidden=true
     tray.textContent='Details'
     treeList()
     previous=snapshot()
     return
   }
   if(!overview()){
     geometry.highlight([])
     if(app.mode!=='systems')geometry.show(false)
   }
   if(!restoring&&(overview()||previous?.mode!==app.mode))showPaths(false)
   tray.hidden=overview()||!['systems','electrical','manufacturing','progress'].includes(app.mode)
   if(active!==state.reveal)state.reveal=null
   if(!overview()&&!context)app.applyLayers()
   if(overview()&&!context){
     geometry.highlight(category?.members.map(n=>n.id)||[])
     const selected=activeSystems[0]
     const caption=$('#caption')
     const note=caption.querySelector('.systemNote')||document.createElement('span')
     note.className='systemNote'
     note.textContent=count>1?view:selected?selected.title+' · '+selected.members.length+' parts':''
     const legend=caption.querySelector('.routeLegend')||document.createElement('div')
     legend.className='routeLegend'
     legend.replaceChildren()
     for(const [type,{mesh}] of geometry.routes){
       if(!mesh.visible||!mesh.count||!mesh.userData.colored)continue
       const text=document.createElement('span')
       text.textContent=({power:'Power',data:'Data',call:'Call',release:'Release',supply:'Supply',return:'Return',oxygen:'Oxygen'})[type]
       text.style.setProperty('--route','#'+media[type][1].toString(16))
       legend.append(text)
     }
     caption.append(legend)
     if(!note.parentElement)caption.append(note)
     caption.classList.toggle('focused',!!selected)
     panel(inspector,false)
   }else{
     if(context){
       const host=app.space==='engineering'&&model.nodes[app.current]&&app.current===(item.host||item.row?.host||item.pair)
       const detail=host?Array.from(info.children):[]
       info.innerHTML='<h3>'+item.kind+'</h3><h2>'+item.title+'</h2><code>'+item.id+'</code><p>'+(item.role||item.description||'')+'</p>'
       const actions=document.createElement('div')
       actions.className='sysActions'
       info.append(actions)
       if(host){
         info.insertAdjacentHTML('beforeend','<p>Showing associated seat pair · '+model.nodes[app.current].title+'</p>')
         const d=document.createElement('details')
         d.innerHTML='<summary>Host engineering details</summary>'
         d.append(...detail.filter(el=>!el.matches('h2,.contextLinks')))
         info.append(d)
       }else if(manufacturing()){
         info.insertAdjacentHTML('beforeend','<p>No manufacturing tasks are linked to this component.</p>')
         button(actions,'Browse tasks',()=>{browser='Tasks';query=input.value='';treeList();panel(parts,true)})
       }else info.insertAdjacentHTML('beforeend','<p>Detailed geometry is available in another view.</p>')
       const electrical=item.system&&item.namespace==='engineering'
       const label=electrical?'Open in Electrical':item.namespace==='engineering'?'Open in Engineering':'Inspect in Passenger systems'
       button(actions,label,()=>{
         remember()
         const mode=electrical?'electrical':item.namespace==='engineering'?item.category.index===6?'structure':'orbit':'systems'
         app.setMode(mode)
         present(item)
       })
       tray.hidden=true
       showPaths(false)
     }else if(item&&app.mode==='systems'){
       const actions=info.querySelector('.sysActions')
       if(actions&&!actions.querySelector('#focusPart')&&!actions.textContent.includes('Focus')){
         const b=button(actions,'Focus',()=>explorer.focus())
         b.id='focusPart';actions.prepend(b)
       }
       if(item.row&&item.namespace!=='psu'&&item.namespace!=='fitting'&&!info.textContent.includes('Passenger unit')){
         button(actions,'Passenger unit',()=>choose(entries.get(item.row.id)))
       }
       if(item.namespace==='psu'||item.namespace==='fitting'||explorer.id.startsWith('PSU-')){
         const row=model.psu.rows[explorer.id]
         if(row){
           const d=document.createElement('details')
           d.innerHTML='<summary>Engineering details</summary><p>'+row.host+' · Deck XYZ '+row.center.map(x=>x.toFixed(2)).join(' / ')+' m</p><p>Illustrative overhead unit. The coordinates identify the assembly centre.</p>'
           info.append(d)
         }
       }
       if(item.namespace==='device'){
         const d=document.createElement('details')
         d.innerHTML='<summary>Engineering details</summary><p>'+item.source+'</p>'
         info.append(d)
       }
     }
     if(item){
       info.querySelector('.contextLinks')?.remove()
       info.querySelector('.revealNotice')?.remove()
       const links=document.createElement('div')
       links.className='contextLinks'
       const groups=item.systems.length?item.systems:[item.category]
       for(const group of groups){
         const system=systems.includes(group)
         button(links,(system?'System · ':'Assembly · ')+group.title,()=>{
         browser=system?'Systems':'Assemblies'
         query=input.value=''
         path=[]
         openGroup(system?group:group.index===5?assemblies[1]:group)
         panel(parts,true)
         })
       }
       if(item.row&&item.namespace!=='psu'&&!info.querySelector('.sysActions')?.textContent.includes('Passenger unit'))button(links,'Overhead · '+item.row.id,()=>choose(entries.get(item.row.id)))
       if(item.row&&item.id!==item.row.host)button(links,'Seat pair · '+item.row.host.split('row').at(-1),()=>choose(entries.get(item.row.host)))
       if(item.kind==='Seats'&&item.row)for(const seat of item.row.seats){
         button(links,'Screen '+seat.seat,()=>choose(entries.get('IFE-'+seat.seat)))
         button(links,'USB '+seat.seat,()=>choose(entries.get('USB-'+seat.seat)))
       }
       if(item.namespace==='engineering'&&item.system&&app.space==='engineering'&&model.manufacturing.plans[id]){
         button(links,'View installation tasks',()=>{remember();app.setMode('manufacturing');present(item)})
       }
       if(item.namespace==='psu')info.querySelector('.fittingList')?.after(links)
       const target=info.querySelector('.sysActions,.row,code')
       if(app.mode==='manufacturing'&&info.querySelector('#links'))info.querySelector('#links').before(links)
       else if(target&&item.namespace!=='psu')target.after(links)
       const name=app.mode==='systems'?item.namespace==='air'&&!explorer.id.startsWith('PSU-')?'Air equipment':item.namespace==='device'?'Entertainment equipment':'Overhead services':
         item.category.index===6?'Structure':item.route?'Wiring':item.system?'Lighting and electrical':'Furnishings'
       if(!context&&state.localLayers.has(name)){
         const notice=document.createElement('p')
         notice.className='revealNotice'
         notice.textContent=state.reveal===id?'Temporarily visible · '+name+' is hidden.':name+' is hidden. '
         if(state.reveal!==id)button(notice,'Reveal',()=>{state.reveal=id;app.visibility();sync()})
         links.after(notice)
       }
       if(!context&&app.mode!=='systems'&&item.system)info.querySelector('#solo')?.setAttribute('aria-pressed','false')
     }
     if(item&&!context){
       const actions=info.querySelector('.sysActions,.row')
       if(actions&&!actions.querySelector('#hidePart')){
         const hide=button(actions,state.hidden.has(id)?'Restore':'Hide',()=>{
           if(state.hidden.has(id))state.hidden.delete(id)
           else state.hidden.add(id)
           app.visibility()
           if(app.mode!=='systems')sync()
           hide.textContent=state.hidden.has(id)?'Restore':'Hide'
         })
         hide.id='hidePart'
       }
     }
     panel(inspector,true)
   }
   input.value=query
   treeList()
   previous=snapshot()
 }
 function back(){
   const old=history.pop()
   if(!old){panel(parts,true);return}
   restoring=true
   changing=true
   state.systems=old.systems
   if(app.mode!==old.mode)app.setMode(old.mode)
   if(old.mode==='systems'){
     explorer.select(old.id,false,old.component)
     explorer.restore(old.systemView)
   }
   else app.select(old.id)
   browser=old.browser
   path=old.path
   category=old.group
   query=old.query
   context=old.context
   changing=false
   if(context)present(context)
   else sync()
   $('#spread').value=old.spread
   if(old.mode==='systems')$('#spread').oninput({target:$('#spread')})
   controls.target.copy(old.target);cam.position.copy(old.camera);controls.update()
   showPaths(old.paths)
   tree.scrollTop=old.scroll
   restoring=false
 }
 function selectOverview(){app.select('');sync()}
 function closeInfo(){
   context=null
   if(app.monitoring){
     panel(inspector,false)
     tray.hidden=false
     tray.textContent=app.mode==='status'?'Show status':'Details'
     return
   }
   if(app.mode==='systems'){
     const origin=history.findLast(s=>s.mode==='systems'&&!s.id)
     const pos=origin?.camera||cam.position.clone(),target=origin?.target||controls.target.clone()
     const local=explorer.id
     explorer.select('')
     geometry.highlight([])
     if(origin||!local){
       cam.position.copy(pos);controls.target.copy(target);controls.update()
     }
   }
   category=null
   state.isolate=null
   sync()
   showPaths(false)
   panel(inspector,false)
   tray.hidden=true
   app.redraw()
 }
 function updateSection(){
   geometry.apply()
   app.redraw()
 }
 for(const b of all('[data-shape]'))b.onclick=()=>{
   state.shape=b.dataset.shape
   if(state.shape==='Sliced')pop($('#sliceTools'))
   else pop(null)
   updateSection()
   geometry.fit()
 }
 $('#slice').oninput=e=>{state.slice=+e.target.value;updateSection()}
 $('#axis').onclick=()=>{state.axis=state.axis==='x'?'z':'x';updateSection();geometry.fit()}
 $('#flip').onclick=()=>{state.side*=-1;updateSection();geometry.fit()}
 $('#frame').onclick=app.fit
 $('#viewMenu').onclick=()=>pop(menu)
 $('#more').onclick=()=>pop($('#options'))
 $('#layerButton').onclick=()=>{layers();pop(layerPanel)}
 $('#partsButton').onclick=()=>{pop(null);panel(parts,!parts.matches('.open'))}
 $('#closeParts').onclick=()=>panel(parts,false)
 $('#closeInfo').onclick=closeInfo
 $('#back').onclick=back
 $('#dismiss').onclick=()=>$('#caption').hidden=true
 tray.onclick=()=>{
   if(app.monitoring){
     panel(inspector,!inspector.matches('.open'))
     tray.hidden=inspector.matches('.open')
   }else showPaths(!document.body.classList.contains('paths'))
 }
 const options=$('#options')
 function action(label,fn){button(options,label,()=>{pop(null);fn()})}
 action('Cabin overview',()=>{app.setMode('systems');explorer.select('');sync()})
 action('Screen 7A',()=>choose(entries.get('IFE-7A')))
 action('Restore hidden parts',()=>{state.hidden.clear();app.visibility(state.hidden);if(overview())updateSection();else sync()})
 action('Reassemble',()=>{if(app.mode==='systems'){$('#spread').value=0;$('#spread').oninput({target:$('#spread')});app.fit()}})
 action('Reset view',()=>{state.amount=0;state.shape='Cutaway';state.hidden.clear();app.reset()})
 action('Reverse cutaway',()=>{if(overview()){state.side*=-1;updateSection();geometry.fit(new T.Vector3(.53,.69,state.side))}})
 for(const [label,dir] of [['From front',[-1,.25,.2]],['From side',[0,.24,1]],['From above',[0,1,.001]]]){
   action(label,()=>{if(overview())geometry.fit(new T.Vector3(...dir));else app.fit()})
 }
 action('Controls and model notes',()=>$('#notes').showModal())
 const layerPanel=$('#layerList')
 function layers(){
   const names=overview()?['Shell','Floor','Furnishings','Overhead services','Entertainment equipment','Electrical equipment','Environmental equipment',...routeLayers]:app.mode==='systems'?explorer.layers():app.layers()
   const hidden=overview()?geometry.hiddenLayers():app.mode==='systems'&&explorer.scope==='pair'?state.seatLayers:state.localLayers
   layerPanel.innerHTML='<div class="paneTitle"><strong>Layers</strong><button class="close" aria-label="Close layers">×</button></div>'
   layerPanel.querySelector('button').onclick=()=>pop(null)
   const actions=document.createElement('div')
   actions.className='layerActions'
   const apply=()=>{
     app.visibility()
     sync()
     for(const box of layerPanel.querySelectorAll('input'))box.checked=!hidden.has(box.value)
   }
   button(actions,'Show all',()=>{
     names.forEach(n=>hidden.delete(n))
     state.hidden.clear()
     state.isolate=null
     apply()
   })
   button(actions,'Reset',()=>{
     names.forEach(n=>hidden.delete(n))
     state.reveal=null
     if(overview()&&state.systems.size)for(const name of ['Shell','Floor','Furnishings'])hidden.add(name)
     else if(overview())for(const name of [...routeLayers,'Electrical equipment','Environmental equipment'])hidden.add(name)
     apply()
   })
   if(overview()){
     button(actions,'Systems only',()=>{
       hidden.clear()
       hidden.add('Shell')
       hidden.add('Floor')
       hidden.add('Furnishings')
       apply()
     })
   }
   for(const name of names){
     if(overview()&&['Shell','Entertainment equipment','Wiring'].includes(name)){
       const heading=document.createElement('h3')
       heading.textContent=({Shell:'Cabin','Entertainment equipment':'Equipment',Wiring:'Connections'})[name]
       layerPanel.append(heading)
     }
     const label=document.createElement('label')
     label.innerHTML='<input type="checkbox">'+name
     const route=Object.values(media).find(m=>m[0]===name)
     if(route)label.insertAdjacentHTML('beforeend','<i style="--route:#'+route[1].toString(16)+'"></i>')
     const box=label.firstChild
     box.value=name
     box.checked=!hidden.has(name)
     box.onchange=()=>{
       state.reveal=null
       if(box.checked)hidden.delete(name)
       else hidden.add(name)
       apply()
     }
     layerPanel.append(label)
   }
   layerPanel.append(actions)
 }
 state.localLayers=new Set()
 state.seatLayers=new Set(['Wiring','Data network'])
 input.addEventListener('input',()=>{
   query=input.value.trim()
   treeList()
   tree.scrollTop=0
 })
 $('#clear').onclick=()=>{input.value=query='';treeList();input.focus()}
 parts.addEventListener('keydown',e=>{
   const list=[...tree.querySelectorAll('button')]
   if(!list.length)return
   const index=list.indexOf(document.activeElement)
   if(e.key==='Enter'&&e.target===input)list[0].click()
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault()
     list[Math.min(list.length-1,Math.max(0,index+(e.key==='ArrowDown'?1:-1)))].focus()
   }
 })
 document.addEventListener('click',e=>{
   if(e.target.closest('#subnav')&&!e.target.closest('[data-focus]'))pop(null)
   if(!app.monitoring&&e.target.closest('#info,#systemMap,#diagram,#sequence')&&!e.target.closest('.contextLinks')&&e.target.closest('button,g')&&!e.target.closest('.member')){
     const before=snapshot()
     setTimeout(()=>{
       if(key()!==active||before?.id!==explorer.id&&app.mode==='systems'||before?.mode!==app.mode){
         if(before)history.push(before)
         sync()
       }else if(!overview()){
         if(app.mode==='systems'){input.value=query;treeList()}
         previous=snapshot()
       }
     })
   }
   if(popup&&!e.target.closest('#viewbar,#viewMenu,#more,#options,#layerList,#layerButton,#sliceTools,[data-shape]'))pop(null)
 },true)
 $('#scopeSelect').addEventListener('change',sync)
 new ResizeObserver(frameSpace).observe($('#atlasDock'))
 new ResizeObserver(frameSpace).observe($('#systemMap'))
 window.addEventListener('resize',frameSpace)
 frameSpace()
 sync()
 return {sync,system,navigate,applyLayers:()=>app.applyLayers(),remember,back,frameSpace,treeList,clear(){query='';context=null;category=null;path=[];browser='Systems';history.length=0;showPaths(false)},select(id,zoom){
   if(!id&&!(app.monitoring&&id===''))return
   remember()
   context=null
   const segment=overview()?state.picked:null
   if(overview()&&entries.has(id)){
     const item=entries.get(id)
     if(item.namespace==='engineering'&&!item.system)app.select(id,zoom)
     else if(item.namespace==='engineering'&&item.system&&id!=='PDU')present(item)
     else explorer.select(id,zoom)
   }else app.select(id,zoom)
   sync()
   if(segment){
     const detail=document.createElement('details')
     detail.open=true
     detail.className='traceRows'
     detail.innerHTML='<summary>'+segment.edges.length+' connection'+(segment.edges.length===1?'':'s')+' · '+segment.edges[0].medium+'</summary>'
     for(const e of segment.edges){
       const row=document.createElement('p')
       row.textContent=e.source+' → '+e.target+' · '+e.provenance
       detail.append(row)
       for(const key of [e.source,e.target])if(entries.has(key))button(detail,entries.get(key).title,()=>choose(entries.get(key)))
     }
     info.querySelector('code')?.after(detail)
     state.picked=null
   }
 },escape(e){
   if(e.key==='/'&&!e.target.matches('input,select,textarea')){e.preventDefault();panel(parts,true);return true}
   if(e.key!=='Escape')return false
   if(popup)pop(null)
   else if(document.body.classList.contains('paths'))showPaths(false)
   else if(app.mode==='status'&&inspector.matches('.open')&&app.current)selectOverview()
   else if(inspector.matches('.open'))closeInfo()
   else if(parts.matches('.open'))panel(parts,false)
   else return false
   return true
 }}
}
