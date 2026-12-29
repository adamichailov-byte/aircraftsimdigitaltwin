import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {exercise} from './exercise.mjs'

export function startInstallation(model,light,groups,fixtures,cabin,onExit){
 const sim=exercise(model,light,cabin),{source,wire,done}=sim
 const dialog=document.createElement('dialog')
 dialog.id='sim'
 dialog.setAttribute('aria-label','Installation exercise')
 dialog.innerHTML=`
 <div class="simHead"><strong>Install ${model.nodes[light].title}</strong><small>Fictional exercise · ${wire} / ${source}</small>
 <button id="undo">Undo</button><button id="restart" title="Keep the shared junction box">Restart light</button><button id="exitSim">Back to cabin</button></div>
 <div class="simBody"><nav aria-label="Installation tasks"></nav>
 <div class="simMain"><div id="stage"><canvas aria-label="3D installation"></canvas>
 <div class="simViews"><button data-view="run">Full run</button><button data-view="box">Junction</button><button data-view="lamp">Lamp</button><button data-view="cover">Access cover</button></div>
 <output></output></div>
 <div class="simPanel" aria-live="polite"></div></div></div>`
 document.body.append(dialog)
 dialog.showModal()
 const $=s=>dialog.querySelector(s)
 const canvas=$('canvas')
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.005,80)
 const orbit=new OrbitControls(cam,canvas)
 orbit.minDistance=.17;orbit.maxDistance=30
 const sun=new T.DirectionalLight(0xfff7ed,2)
 sun.position.set(-5,9,6)
 scene.add(sun,new T.HemisphereLight(0xffffff,0xb1c9d1,1.8))
 const owned=[]
 function copy(id){
   const g=groups[id].clone()
   g.visible=true
   g.position.y=model.nodes[id].route?0:model.nodes[id].pos[2]
   for(const m of g.children){
     m.material=m.material.clone()
     m.material.color.set(m.material.userData.initial)
     m.material.emissive.set(0);m.material.depthTest=true
     m.renderOrder=0
     owned.push(m.material)
   }
   scene.add(g)
   return g
 }
 const cable=copy(wire),lamp=copy(light),box=copy(source)
 const cover=fixtures.copy('CV-'+wire),saddle=fixtures.copy('CL-'+wire)
 scene.add(cover,saddle,fixtures.copy('BR-'+light),fixtures.copy('BR-'+source))
 const straps=saddle.children.filter(m=>m.userData.retainer)
 const points=model.nodes[wire].route.map(([x,y,z])=>new T.Vector3(x,z,y))
 const collars=[]
 for(const [a,b] of [[points[0],points[1]],[points.at(-1),points.at(-2)]]){
   const geom=new T.CylinderGeometry(.027,.027,.055,16)
   const mat=new T.MeshStandardMaterial({color:0x006456})
   owned.push(geom,mat)
   const collar=new T.Mesh(geom,mat)
   const direction=b.clone().sub(a).normalize()
   collar.position.copy(a).addScaledVector(direction,a===points[0]?.185:.065)
   collar.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction)
   scene.add(collar);collars.push(collar)
 }
 const line=cable.children[0]
 line.geometry=line.geometry.clone()
 owned.push(line.geometry)
 line.material.color.set(0xdb6512)
 const point=saddle.position.clone()
 const mid=lamp.position.clone().lerp(box.position,.5)
 mid.y=2.04
 const ray=new T.Raycaster()
 let view='run',selected=sim.next()||sim.close,failed=false,feedback='',moving=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 function render(){
   renderer.render(scene,cam)
   const v=point.clone().sub(cam.position)
   ray.far=v.length()
   ray.set(cam.position,v.normalize())
   const concealed=ray.intersectObject(cover,true).length>0
   const flag=$('output')
   flag.classList.toggle('blocked',sim.early||concealed)
   flag.textContent=sim.early?'Early closure · reopen before continuing':done.has(sim.close)?'Installation complete · cover closed':
     view==='cover'?(concealed?'Cover obstructs the inspection point':done.has(sim.inspect)?'Exposed run inspected':done.has('route:'+wire)?'Cable exposed for review':'Empty harness saddle'):
     `${done.size} / ${sim.order.length} tasks complete · drag to orbit`
   flag.dataset.obstructed=concealed
 }
 function frame(name){
   view=name
   const target=mid.clone(),dir=new T.Vector3(-.16,1,.63)
   let distance=Math.max(2.8,(Math.abs(box.position.x-lamp.position.x)+1.3)*1.65/cam.aspect+1)
   if(name==='cover'){
     target.copy(point);target.y+=.09
     dir.set(-.85,.83,.22)
     distance=.88/Math.min(1,cam.aspect)
   }else if(name!=='run'){
     const g=name==='box'?box:lamp
     target.copy(g.position);target.y=model.nodes[g.name].pos[2]+.12
     dir.set(-.44,.8,.95)
     distance=1.48/Math.min(1,cam.aspect)
   }
   orbit.target.copy(target);cam.position.copy(target).addScaledVector(dir.normalize(),distance)
   orbit.update()
   dialog.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===name))
   render()
 }
 const observer=new ResizeObserver(()=>{
   const w=canvas.clientWidth,h=canvas.clientHeight
   if(!w||!h)return
   renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();frame(view)
 })
 observer.observe(canvas)
 orbit.addEventListener('change',render)
 dialog.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>frame(b.dataset.view))
 function cameraFor(id){
   const [action,part]=id.split(':')
   return ['mount','site'].includes(action)?part===source?'box':'lamp':['access','retain','inspect','close'].includes(action)?'cover':'run'
 }
 function pose(action='',p=1){
   for(const obj of [box,lamp]){
     const installed=done.has('mount:'+obj.name)
     obj.visible=installed
     obj.position.y=model.nodes[obj.name].pos[2]+(action==='mount:'+obj.name?.22*(1-p):0)
   }
   cable.visible=done.has('route:'+wire)
   const count=line.geometry.attributes.position.count
   line.geometry.setDrawRange(0,action==='route:'+wire?3*Math.floor(count*p/3):count)
   straps.forEach(m=>{m.visible=done.has('retain:'+wire);m.scale.setScalar(action==='retain:'+wire?p:1)})
   collars.forEach(c=>{c.visible=done.has('join:'+wire);c.scale.setScalar(action==='join:'+wire?p:1)})
   // Cloned Euler angles can use the opposite branch beyond 90 degrees.
   // Reconstruct the whole hinge frame so closing swings over the saddle.
   const fraction=action==='hinge'?(sim.closed?p:1-p):Number(sim.closed)
   cover.rotation.set(-1.92*(1-fraction),-Math.PI/2,0,'YXZ')
   render()
 }
 function animate(action){
   cancelAnimationFrame(moving)
   const start=performance.now()
   function tick(now){
     const p=reduced?1:T.MathUtils.clamp((now-start)/550,0,1)
     canvas.dataset.moving=String(p<1)
     pose(action,p*p*(3-2*p))
     if(p<1)moving=requestAnimationFrame(tick)
   }
   tick(start)
 }
 const describe=id=>model.manufacturing.tasks[id]
 function choose(id){
   selected=id;failed=false;feedback=''
   cancelAnimationFrame(moving);canvas.dataset.moving='false';pose();frame(cameraFor(id));draw()
 }
 function apply(id){
   failed=!sim.attempt(id)
   feedback=failed?'':describe(id).result
   selected=failed?id:sim.next()||id
   frame(cameraFor(id));animate(id===sim.close?'hinge':id);draw()
 }
 function draw(){
   const nav=$('nav'),panel=$('.simPanel'),finished=done.has(sim.close)
   const progress=done.size+' of '+sim.order.length
   nav.innerHTML='<h3>Installation · '+progress+'</h3><progress aria-label="Tasks complete" max="'+sim.order.length+'" value="'+done.size+'"></progress>'
   for(const key of sim.order){
     const b=document.createElement('button'),complete=done.has(key)
     const blocked=sim.missing(key).length || sim.early
     b.className=(key===selected?'active ':'')+(complete?'done':blocked?'waiting':'ready')
     b.dataset.step=key
     b.innerHTML='<b>'+(complete?'✓':sim.order.indexOf(key)+1)+'</b><span>'+sim.name(key)+'<small>'+(complete?'Complete':blocked?'Blocked':'Ready')+'</small></span>'
     b.onclick=()=>choose(key)
     nav.append(b)
   }
   if(innerWidth<=810)nav.querySelector('.active').scrollIntoView({block:'nearest',inline:'nearest'})
   $('#undo').disabled=!sim.canUndo
   const branch=document.createElement('p')
   branch.className='simBranch'
   branch.textContent=source+' · '+cabin.branch(source).message
   nav.append(branch)
   panel.innerHTML=''
   const button=(container,label,cb,id)=>{
     const b=document.createElement('button');b.textContent=label;b.onclick=cb;b.id=id;container.append(b)
     return b
   }
   const missing=sim.missing(selected)
   const actions=document.createElement('div');actions.className='simActions'
   if(sim.early){
     panel.innerHTML='<h2 class="notice">Access closed too soon</h2><p>The cover hides the saddle and prevents the retention check. Closure has not been accepted. Reopen it to resume the installation.</p>'
     button(actions,'Reopen cover',()=>{sim.reopen();selected=sim.next();failed=false;feedback='Access restored. The attempted closure did not count.';frame('cover');animate('hinge');draw()},'reopen').className='primary'
     button(actions,'View obstruction',()=>frame('cover'),'seeCover')
   }else if(finished){
     panel.innerHTML='<h2>Installation complete</h2><p>Both housings are mounted. The harness is secured and connected, the exposed run was inspected, and the cover is now closed.</p>'
     button(actions,'View full run',()=>frame('run'),'finishView').className='primary'
     button(actions,'Try another order',reset,'again')
   }else{
     const t=describe(selected)
     panel.innerHTML='<h2>'+t.title+'</h2><p>'+t.instruction+'</p>'
     if(failed){
       panel.innerHTML+='<p class="notice">Blocked · complete these prerequisites first</p>'
       for(const edge of missing){
         button(panel,sim.name(edge.before)+' — '+edge.why,()=>choose(edge.before),'need-'+edge.before).className='blocker'
       }
     }else if(feedback)panel.innerHTML+='<p style="color:#006f64">✓ '+feedback+'</p>'
     if(done.has(selected)){
       button(actions,'Next ready task',()=>choose(sim.next()),'nextReady').className='primary'
     }else{
       button(actions,missing.length?'Try this step':'Perform step',()=>apply(selected),'perform').className='primary'
       if(missing.length)button(actions,'Next ready task',()=>choose(sim.next()),'nextReady')
     }
     if(selected===sim.close&&missing.length){
       button(actions,'Preview early closure',()=>{sim.preview();frame('cover');animate('hinge');draw()},'warning')
     }
     const hint=document.createElement('small')
     hint.textContent=done.has(selected)?'Already complete':missing.length?'No progress until prerequisites are met.':'Choose any task to try a different order.'
     actions.append(hint)
   }
   panel.append(actions)
   panel.scrollTop=0
 }
 function reset(){
   sim.reset();choose(sim.next());frame('run')
 }
 $('#undo').onclick=()=>{const id=sim.undo();if(id)choose(id)}
 $('#restart').onclick=reset
 $('#exitSim').onclick=()=>dialog.close()
 dialog.onclose=()=>{
   observer.disconnect();cancelAnimationFrame(moving);orbit.dispose()
   owned.forEach(x=>x.dispose());renderer.dispose();renderer.forceContextLoss()
   dialog.remove();onExit()
 }
 choose(selected);frame('run')
}
