import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const dark=0x182634,navy=0x193551,denim=0x284965,trim=0x4c718b,chrome=0x8999a5,pearl=0xcbd1d5
const paint=(w,h,draw)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
const cloth=paint(128,128,(ctx,w,h)=>{
 let seed=101
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   seed=seed*16807%2147483647
   const k=200+seed%38+((x+y)%3)*8
   ctx.fillStyle='rgb('+[k,k,k]+')';ctx.fillRect(x,y,1,1)
 }
})
cloth.wrapS=cloth.wrapT=T.RepeatWrapping
cloth.repeat.set(3,3)
function batch(){
 const shapes=new Map()
 let layer=''
 function add(geo,c,x,y,z,t=0){
   const flat=geo.index?geo.toNonIndexed():geo
   flat.rotateZ(t).translate(x,y,z)
   const id=layer+':'+c
   if(!shapes.has(id))shapes.set(id,[])
   shapes.get(id).push(flat)
   return flat
 }
 const b=(c,x,y,z,w,h,d,r=0,t=0)=>add(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,t)
 const tube=(c,r,points)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),points.length*3,r,7,false),c,0,0,0)
 function finish(){
   const group=new T.Group()
   for(const [id,geos] of shapes){
     const [part,hex]=id.split(':'),color=Number(hex)
     const mat=new T.MeshStandardMaterial({color,roughness:.64,metalness:color===chrome?.43:.04})
     if(['trim','belt','carpet'].includes(part))mat.map=cloth
     mat.userData.initial=color
     const mesh=new T.Mesh(mergeGeometries(geos),mat)
     mesh.userData.part=part==='pocket'?'tray':part
     mesh.userData.hinged=part==='tray'
     group.add(mesh)
   }
   return group
 }
 return {b,add,tube,finish,layer:name=>layer=name}
}
let prototype
export function seatPair(g){
 if(!prototype)prototype=makePair()
 for(const original of prototype.children){
   const m=original.clone()
   m.material=original.material.clone()
   g.add(m)
 }
}
function makePair(){
 const {b,add,tube,finish,layer}=batch()
 layer('frame')
 for(const x of [-.17,.154])b(chrome,x,.335,0,.045,.052,.932,.009)
 for(const z of [-.25,.25]){
   layer('frame')
   b(dark,0,.374,z,.526,.066,.439,.027)
   b(chrome,0,.023,z,.464,.036,.049,.009)
   for(const side of [-1,1]){
     b(dark,side*.185,.037,z,.085,.053,.074,.012)
     b(chrome,side*.123,.186,z,.052,.324,.044,.013,side*.335)
     b(dark,side*.125,.178,z,.02,.245,.046,.008,side*.335)
   }
   layer('trim')
   b(navy,-.039,.449,z,.52,.107,.438,.051,-.048)
   b(denim,-.054,.482,z,.455,.057,.324,.027,-.038)
   b(navy,.213,.759,z,.151,.664,.442,.073,-.115)
   b(denim,.134,.75,z,.053,.415,.315,.026,-.115)
   for(const side of [-1,1]){
     b(navy,.144,.745,z+side*.174,.093,.448,.079,.037,-.115)
     tube(trim,.003,[[.118,.543,z+side*.136],[.105,.682,z+side*.136],[.135,.851,z+side*.136],[.157,.926,z+side*.128]])
     tube(trim,.003,[[-.287,.49,z+side*.159],[-.221,.504,z+side*.159],[.092,.495,z+side*.159]])
   }
   b(navy,.211,1.012,z,.16,.204,.389,.056,-.115)
   b(0x406482,.137,1.015,z,.071,.16,.326,.033,-.115)
   b(0x4b8c95,.218,1.108,z,.101,.018,.26,.007)
   for(const side of [-1,1])b(navy,.137,1.014,z+side*.168,.1,.169,.066,.03,-.1)
   layer('belt')
   for(const s of [-1,1]){
     const strap=b(dark,0,0,0,.052,.009,.194,.003)
     strap.rotateY(-s*.68).translate(-.014,.519,z+.105*s)
   }
   b(chrome,-.074,.529,z-.01,.06,.021,.058,.005)
   b(dark,-.074,.542,z-.012,.041,.009,.04,.003)
   b(chrome,-.074,.528,z+.041,.033,.009,.047,.003)
   layer('shell')
   b(0x8796a2,.277,.733,z,.058,.55,.425,.028,-.115)
   b(0xb0bdc7,.302,.767,z,.027,.437,.393,.013,-.115)
   layer('carrier')
   b(0x243744,.329,.87,z,.022,.223,.361,.01,-.115)
   b(chrome,.343,.87,z,.01,.184,.31,.004,-.115)
   for(const u of [-1,1])for(const v of [-1,1])
     b(0xabb7be,.343+u*.011,.87+u*.097,z+v*.169,.009,.012,.012,.004)
   layer('tray')
   b(0x455866,.313,.598,z,.035,.223,.355,.016,-.115)
   b(pearl,.33,.6,z,.022,.204,.335,.011,-.115)
   b(0x9eacb5,.314,.6,z,.006,.162,.292,.003,-.115)
   b(0xb6c1c9,.342,.60,z,.006,.167,.298,.003,-.115)
   layer('pocket')
   b(dark,.359,.697,z,.018,.031,.07,.009)
   b(chrome,.369,.697,z,.008,.016,.05,.004)
   for(const s of [-1,1]){
     b(chrome,.306,.52,z+s*.176,.024,.141,.015,.006,-.15)
     b(dark,.319,.507,z+s*.176,.017,.02,.023,.008)
   }
   b(dark,.294,.405,z,.045,.149,.341,.018,-.16)
   b(0xe4decf,.304,.453,z-.047,.018,.068,.161,.006,-.16)
   b(0xd06e32,.315,.464,z-.047,.007,.014,.156,.003)
   b(navy,.323,.39,z,.023,.106,.349,.01,-.16)
   b(trim,.333,.444,z,.014,.014,.346,.005)
   layer('loom')
   tube(dark,.008,[[.122,.245,0],[.165,.27,z*.7],[.22,.325,z+.142],[.251,.515,z+.176],[.292,.73,z+.166],[.307,.84,z+.14]])
   b(0xc39742,.298,.807,z+.151,.028,.038,.031,.004)
 }
 layer('arms')
 for(const z of [-.474,0,.474]){
   b(chrome,.1,.508,z,.055,.228,.034,.012,-.23)
   b(dark,-.026,.624,z,.408,.05,.053,.02)
   b(0x415770,-.033,.653,z,.396,.024,.056,.012)
   b(chrome,-.178,.627,z,.065,.016,.055,.006)
 }
 return finish()
}

const windowMap=paint(256,384,(c,w,h)=>{
 const grad=c.createLinearGradient(0,0,0,h)
 for(const [a,col] of [[0,'#72b4df'],[.46,'#c5e3f1'],[.57,'#f8fcff'],[.9,'#d8e2ed'],[1,'#b1c9da']])grad.addColorStop(a,col)
 c.fillStyle=grad;c.fillRect(0,0,w,h)
 for(let i=0;i<90;i++){
   c.fillStyle='#ffffff33';c.beginPath();c.ellipse(i*47%w,210+i*7%150,33,10,0,0,7);c.fill()
 }
})
const monitor=paint(512,288,(c,w,h)=>{
 const bg=c.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#102943');bg.addColorStop(1,'#14687b')
 c.fillStyle=bg;c.fillRect(0,0,w,h)
 c.fillStyle='#9bebe0';c.font='600 16px Arial';c.fillText('C A B I N    /    5 2',26,32)
 c.fillStyle='#fff';c.font='bold 38px Arial';c.fillText('Welcome aboard',26,84)
 for(const [i,label] of ['Movies','Music','Flight map'].entries()){
   const x=26+i*156
   c.fillStyle=['#296383','#bb7945','#398579'][i];c.fillRect(x,116,145,131)
   c.strokeStyle='#ffffffab';c.lineWidth=3;c.beginPath()
   if(i===0){c.moveTo(x+63,139);c.lineTo(x+93,157);c.lineTo(x+63,175);c.closePath()}
   if(i===1)for(let k=0;k<9;k++){const d=7+14*Math.sin(k*5)**2;c.moveTo(x+40+8*k,158-d);c.lineTo(x+40+8*k,158+d)}
   if(i===2){c.arc(x+72,157,23,0,7);c.moveTo(x+49,157);c.lineTo(x+95,157);c.moveTo(x+72,134);c.bezierCurveTo(x+50,152,x+56,172,x+72,180)}
   c.stroke();c.fillStyle='#fff';c.font='bold 20px Arial';c.fillText(label,x+14,225)
 }
})
export function face(g){
 const geo=new T.PlaneGeometry(.292,.161)
 geo.rotateY(Math.PI/2);geo.translate(.019,0,0)
 const mat=new T.MeshStandardMaterial({map:monitor,emissiveMap:monitor,emissive:0x323232,roughness:.35})
 mat.userData.initial=0xffffff
 g.add(new T.Mesh(geo,mat))
}
function profile(bat,points,x,length,s,c){
 const shape=new T.Shape()
 points.forEach(([z,y],i)=>i?shape.lineTo(-s*z,y):shape.moveTo(-s*z,y))
 shape.closePath()
 const geo=new T.ExtrudeGeometry(shape,{depth:length,bevelEnabled:false})
 geo.rotateY(Math.PI/2)
 bat.add(geo,c,x,0,0)
}
function windowPanel(g,x,s){
 const shape=new T.Shape()
 shape.moveTo(-.116,-.071)
 shape.bezierCurveTo(-.116,-.19,.116,-.19,.116,-.071)
 shape.lineTo(.116,.071)
 shape.bezierCurveTo(.116,.19,-.116,.19,-.116,.071)
 shape.closePath()
 const geo=new T.ShapeGeometry(shape,16),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/.232+.5,uv.getY(i)/.326+.5)
 const win=new T.Mesh(geo,new T.MeshBasicMaterial({map:windowMap,side:T.DoubleSide}))
 win.position.set(x,1.035,s*1.361);g.add(win)
}
export function interior(model){
 const shell=new T.Group(),extras=new T.Group()
 const bat=batch(),{b,layer}=bat
 const rows=Object.values(model.nodes).filter(n=>n.kind==='Seats'&&n.pos[1]<0)
 layer('carpet')
 b(0x29394b,7.6,.007,0,15.32,.01,2.79)
 for(const s of [-1,1]){
   for(const z of [.225,.236])b(0x778797,7.6,.013,s*z,15.25,.002,.004)
   layer('wall'+s)
   profile(bat,[[1.31,0],[1.39,.41],[1.41,1.14],[1.36,1.36],[1.17,1.65],[1.51,1.65],[1.51,0]],-.07,15.4,s,0xb9c4cf)
   b(0x5d717d,7.6,.074,1.313*s,15.4,.105,.041)
   b(0x8298a7,7.6,.653,1.385*s,15.4,.028,.046)
   for(const row of rows){
     const x=row.pos[0]
     b(0xd8dee1,x,1.037,s*1.416,.784,.712,.047,.014)
     b(0xbac5cf,x,1.035,s*1.395,.325,.438,.049,.024)
     b(0xeff2f3,x,1.035,s*1.381,.296,.407,.031,.015)
     b(0x869ba7,x,1.035,s*1.372,.243,.333,.018,.009)
     windowPanel(extras,x,s)
     b(0xd5dce0,x,1.20,s*1.356,.098,.021,.016,.007)
   }
   layer("bins"+s)
   // Continuous coves, individual curved bin fronts and recessed release handles.
   profile(bat,[[1.28,1.52],[1.15,1.42],[.79,1.49],[.61,1.62],[.59,1.85],[.72,2.04],[1.29,1.92]],0,15.2,s,0x657686)
   for(let i=0;i<12;i++){
     const x=.06+i*1.25
     const curve=[[1.24,1.52],[1.14,1.425],[.81,1.475],[.68,1.52]]
     for(let k=0;k<=44;k++){
       const a=-1.02+k*1.836/44
       curve.push([.709-.178*Math.cos(a),1.774+.29*Math.sin(a)])
     }
     curve.push([.74,2.027],[1.24,1.95])
     profile(bat,curve,x,1.239,s,0xdde1e4)
     b(0x536375,x+.62,1.659,s*.535,.182,.053,.02,.009)
     b(0xa8b2ba,x+.62,1.652,s*.522,.15,.027,.014,.006)
   }
   // Service channel beneath the bin supports the flush vent plates.
   profile(bat,[[.614,1.58],[.62,1.51],[.688,1.437],[1.064,1.437],[1.09,1.53]],2,10.82,s,0xc4d1dc)
   for(const [i,row] of rows.entries()){
     const sign=paint(192,56,c=>{
       c.fillStyle='#243647';c.fillRect(0,0,192,56)
       c.fillStyle='#fff';c.font='bold 34px Arial';c.fillText(String(i+1),14,40)
       c.font='bold 22px Arial';c.fillText(s<0?'A   B':'C   D',88,36)
     })
     const label=new T.Mesh(new T.PlaneGeometry(.144,.042),new T.MeshBasicMaterial({map:sign}))
     label.position.set(row.pos[0]+.145,1.553,s*.562);label.rotation.y=s>0?Math.PI:0
     extras.add(label)
   }
   b(0xfdf7e7,7.6,1.427,s*1.12,15.2,.019,.099)
   layer("roof"+s)
   b(0xe8e8df,7.6,1.986,s*.54,15.2,.05,.12)
   for(let i=0;i<10;i++){
     profile(bat,[[0,2.115],[.2,2.104],[.39,2.071],[.54,2.013],[.64,2.09],[.64,2.19],[0,2.19]],i*1.52,1.514,s,0xd7dfe5)
   }
 }
 layer("ends")
 for(const x of [-.055,15.23]){
   b(0xc4ccd2,x,1.07,0,.04,2.16,2.84)
   b(0x738695,x<1?x+.03:x-.03,1,0,.033,2,.73)
   for(let i=-10;i<=10;i++)b(0x52677c,x<1?x+.052:x-.052,.955,i*.032,.03,1.88,.027,.012)
 }
 const fitted=bat.finish()
 for(const m of extras.children)m.userData.part='wall'+Math.sign(m.position.z)
 const exitMap=paint(288,76,c=>{
   c.fillStyle='#fcfaf4';c.fillRect(0,0,288,76)
   c.fillStyle='#bd3e30';c.font='bold 57px Arial';c.textAlign='center';c.fillText('EXIT',144,58)
 })
 for(const x of [1.59,7.91,13.69]){
   const sign=new T.Mesh(new T.PlaneGeometry(.291,.077),new T.MeshBasicMaterial({map:exitMap}))
   sign.position.set(x,2.036,0);sign.rotation.y=Math.PI/2
   sign.userData.part="roof1"
   extras.add(sign)
   const back=sign.clone();back.rotation.y=-Math.PI/2;extras.add(back)
 }
 for(const m of fitted.children){
   if([0xd7dfe5,0xdde1e4,0xb9c4cf].includes(m.material.userData.initial))m.material.emissive.set(0x777977)
   if([0xfdf7e7,0xe8e8df].includes(m.material.userData.initial))m.material.emissive.set(0xfff2d7)
 }
 shell.add(fitted,extras)
 return shell
}
