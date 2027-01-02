import {finishSurface,seatOcclusion,panelLight} from './finishes.js'
import {combine} from './mesh.js'
import {leg} from './seatPath.mjs'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const dark=0x182634,navy=0x142647,denim=0x20365a,trim=0x667e9d,chrome=0x8999a5,pearl=0xcbd1d5
const paint=(w,h,draw)=>{
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
function batch(coarse=false){
 const shapes=new Map()
 let layer=''
 function add(geo,c,x,y,z,t=0){
   const flat=geo.index?geo.toNonIndexed():geo
   flat.rotateZ(t).translate(x,y,z)
   flat.userData.sourceSlot={layer,position:[x,y,z],rotationZ:t,shape:geo.type}
   const id=layer+':'+c
   if(!shapes.has(id))shapes.set(id,[])
   shapes.get(id).push(flat)
   return flat
 }
 const b=(c,x,y,z,w,h,d,r=0,t=0)=>add(r&&!coarse?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),c,x,y,z,t)
 const tube=(c,r,points)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),points.length*(coarse?1:3),r,coarse?4:7,false),c,0,0,0)
 function finish(){
   const group=new T.Group()
   for(const [id,geos] of shapes){
     const [part,hex]=id.split(':'),color=Number(hex)
     const mat=new T.MeshStandardMaterial({color,roughness:.64,metalness:color===chrome?.43:.04})
     if(part==='belt')mat.side=T.DoubleSide
     if(part==='frame'&&color===chrome)mat.metalness=.62
     mat.userData.initial=color
     const geometry=mergeGeometries(geos)
     const seat=['frame','trim','belt','shell','tray','carrier','arms','loom','pocket'].includes(part)
     if(seat){
       seatOcclusion(geometry,part)
       mat.vertexColors=true
     }
     if(seat||part==='carpet'||part==='ends'||color===0xdde1e4||color===0xe1e3df)
       finishSurface(mat,part,geometry)
     if(color===0x203257||/^(roof|bins|wall)/.test(part))panelLight(mat,part)
     if(part.startsWith('wall')&&[0xc8d1d5,0x9dabb9].includes(color))finishSurface(mat,'liner',geometry)
     const mesh=new T.Mesh(geometry,mat)
     mesh.userData.sourceSlots=geos.map(geo=>geo.userData.sourceSlot)
     mesh.userData.part=part==='pocket'?'tray':part
     mesh.userData.hinged=part==='tray'
     group.add(mesh)
   }
   if(coarse)for(const part of ['frame','arms','trim','belt','shell','carrier','tray','loom']){
     for(const hinged of [false,true]){
       const meshes=group.children.filter(m=>m.userData.part===part&&m.userData.hinged===hinged)
       combine(group,meshes)
     }
   }
   return group
 }
 return {b,add,tube,finish,layer:name=>layer=name}
}
const prototypes=new Map()
export function seatPair(g,detail=false){
 const sign=-Math.sign(g.position.z)
 const key=sign+':'+detail
 if(!prototypes.has(key))prototypes.set(key,makePair(sign,!detail))
 for(const original of prototypes.get(key).children){
   const m=original.clone()
   m.material=original.material.clone()
   g.add(m)
 }
}
// A station specifies height, centre, depth, width and corner softness.
// The same rings describe the seat pan in its longitudinal frame.
function loft(stations,center,pan=false,count=32){
 const vertices=[],uv=[],idx=[]
 const signed=(x,n)=>Math.sign(x)*Math.abs(x)**n
 for(const [i,[y,x,d,w,n=.58,crown=0]] of stations.entries()){
   for(let k=0;k<=count;k++){
     const a=k*2*Math.PI/count
     const lateral=signed(Math.sin(a),n)
     const depth=x+d*.5*signed(Math.cos(a),n)+crown*lateral**2
     vertices.push(...(pan?[y,depth,center+lateral*w*.5]:[depth,y,center+lateral*w*.5]))
     uv.push(k/count,y*2)
     if(!i||!k)continue
     const p=i*(count+1)+k
     idx.push(p-count-2,p-1,p,p-count-2,p,p-count-1)
   }
 }
 const last=(stations.length-1)*(count+1)
 for(let k=1;k<count-1;k++)idx.push(0,k,k+1,last,last+k+1,last+k)
 if(pan)idx.reverse()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx)
 geo.computeVertexNormals()
 const normals=geo.attributes.normal
 for(let i=0;i<stations.length;i++){
   const p=i*(count+1),q=p+count
   const v=new T.Vector3().fromBufferAttribute(normals,p).add(new T.Vector3().fromBufferAttribute(normals,q)).normalize()
   normals.setXYZ(p,...v.toArray());normals.setXYZ(q,...v.toArray())
 }
 return geo
}
function trayInsert(bat,z){
 const surface=new T.Shape()
 const w=.156,h=.084
 surface.moveTo(-w,-h)
 surface.lineTo(w,-h)
 surface.lineTo(w,h)
 surface.lineTo(-w,h)
 surface.closePath()
 const hole=new T.Path()
 hole.absarc(.106,.052,.037,0,Math.PI*2,true)
 surface.holes.push(hole)
 const plate=new T.ExtrudeGeometry(surface,{depth:.005,bevelEnabled:false,curveSegments:16})
 plate.rotateY(-Math.PI/2)
 bat.add(plate,0xd4dbe0,.304,.604,z,-.115)
 const wall=new T.LatheGeometry([new T.Vector2(.037,.001),new T.Vector2(.036,.003),
   new T.Vector2(.033,.006),new T.Vector2(.031,.008),new T.Vector2(.001,.008)],32)
 wall.rotateZ(-Math.PI/2)
 bat.add(wall,0x9fadb7,.303,.656,z+.106,-.115)
}
function makePair(sign,coarse){
 const {b,add,tube,finish,layer}=batch(coarse)
 const form=(c,z,stations,pan)=>add(loft(stations,z,pan,coarse?18:36),c,0,0,0)
 const disk=(c,x,y,z,r,h)=>add(new T.CylinderGeometry(r,r,h,coarse?8:20).rotateX(Math.PI/2),c,x,y,z)
 const polymer=0xc1c8d2,ink=0x283342,accent=0x7696be
 layer('frame')
 for(const x of [-.153,.166])add(new T.CylinderGeometry(.023,.023,.94,16).rotateX(Math.PI/2),chrome,x,.332,0)
 for(const z of [-.25,.25]){
   layer('frame')
   b(ink,-.022,.365,z,.506,.045,.419,.018)
   b(chrome,0,.019,z,.48,.018,.048,.007)
   for(const s of [-1,1]){
     const base=s<0?leg.foot[0]:.196
     const mid=(base+(s<0?leg.head[0]:.106))/2
     b(ink,base,.029,z,.083,.04,.073,.012)
     b(chrome,base,.049,z,.065,.016,.061,.006)
     if(s<0&&z===sign*.25){
       // Open channel with separate back, flanges and removable inner face.
       b(chrome,mid,.179,z+sign*.008,.066,.282,.018,.006,-leg.angle)
       for(const edge of [-1,1])b(chrome,mid+edge*.029,.179+edge*.01,z-sign*.023,.008,.282,.047,.003,-leg.angle)
       layer('loom')
       b(ink,mid,.179,z-sign*.049,.062,.267,.006,.003,-leg.angle)
       for(const k of [-1,1])disk(chrome,mid+k*.036,.179+k*.106,z-sign*.053,.005,.003)
       layer('frame')
       b(ink,base,.014,z-sign*.026,.058,.024,.05,.007)
       b(chrome,base,.001,z-sign*.026,.073,.006,.063,.003)
     }else{
       b(chrome,mid,.179,z,.057,.284,.036,.011,s*leg.angle)
       b(ink,mid,.179,z,.029,.228,.038,.009,s*leg.angle)
     }
     b(ink,s*.11,.316,z,.08,.054,.06,.011)
   }
   for(const s of [-1,1]){
     b(chrome,.12,.32,z+s*.17,.17,.032,.032,.008)
     disk(ink,.205,.386,z+s*.197,.042,.025)
     disk(chrome,.205,.386,z+s*.211,.022,.007)
   }
   b(chrome,0,.313,z*.71,.29,.014,.045,.004)
   b(chrome,0,.285,z*.71,.29,.06,.01,.004)
   layer('trim')
   form(navy,z,[
     [-.328,.448,.023,.33,.85],[-.322,.451,.055,.385],[-.302,.456,.089,.42],
     [-.26,.458,.115,.437],[-.192,.455,.117,.444],[-.07,.447,.108,.443],
     [.073,.444,.11,.432],[.147,.45,.12,.428],[.19,.453,.09,.396],[.205,.453,.048,.347]
   ],true)
   form(denim,z,[
     [-.321,.46,.02,.234],[-.312,.468,.054,.29],[-.29,.483,.065,.313],
     [-.252,.493,.052,.319],[-.175,.495,.042,.328],[-.06,.489,.041,.325],
     [.07,.486,.04,.317],[.14,.488,.035,.315],[.175,.482,.02,.295]
   ],true)
   form(navy,z,[
     [.438,.184,.132,.365],[.48,.186,.138,.418],[.553,.175,.148,.431],
     [.626,.167,.139,.414],[.69,.184,.128,.401],[.806,.203,.135,.428],
     [.894,.214,.133,.449],[.946,.222,.119,.44],[.982,.234,.098,.408],
     [1.035,.244,.086,.354],[1.07,.256,.06,.288]
   ])
   form(denim,z,[
     [.484,.131,.046,.271],[.524,.111,.066,.303],[.61,.091,.068,.311],
     [.676,.108,.061,.281],[.764,.129,.063,.294],[.88,.147,.072,.329],
     [.931,.16,.05,.324],[.96,.17,.029,.281]
   ])
   for(const s of [-1,1]){
     const side=z+s*.17
     form(navy,side,[
       [.485,.132,.048,.057],[.56,.114,.086,.087],[.652,.108,.102,.092],
       [.745,.136,.102,.082],[.87,.15,.101,.09],[.934,.164,.075,.086],[.973,.18,.038,.057]
     ])
     tube(trim,.0023,[[.102,.516,z+s*.145],[.083,.605,z+s*.151],[.099,.681,z+s*.137],[.131,.86,z+s*.158],[.143,.94,z+s*.151]])
     tube(trim,.0022,[[-.318,.467,z+s*.138],[-.289,.496,z+s*.151],[-.243,.51,z+s*.158],[-.08,.501,z+s*.159],[.102,.501,z+s*.155],[.145,.49,z+s*.149]])
   }
   form(navy,z,[
     [.918,.171,.061,.3],[.933,.166,.094,.355],[.982,.166,.121,.397],
     [1.06,.176,.129,.398],[1.103,.184,.109,.355],[1.123,.19,.077,.282],[1.129,.193,.052,.207]
   ])
   form(0x1c3053,z,[
     [.939,.142,.036,.26],[.955,.126,.058,.296],[.979,.119,.067,.313],
     [1.065,.13,.069,.31],[1.096,.146,.051,.28],[1.108,.157,.03,.236]
   ])
   for(const s of [-1,1])form(navy,z+s*.165,[
     [.942,.128,.042,.044],[.963,.11,.087,.069],[1.012,.104,.106,.075],
     [1.068,.113,.095,.072],[1.098,.129,.067,.047]
   ])
   tube(accent,.004,[[.149,1.108,z-.139],[.146,1.115,z-.092],[.145,1.117,z],[.146,1.115,z+.092],[.149,1.108,z+.139]])
   // Double piping follows the rounded headrest and its wing seams.
   for(const s of [-1,1]){
     tube(0x425778,.0018,[[.089,.962,z+s*.123],[.079,1.012,z+s*.13],[.089,1.068,z+s*.128],[.111,1.098,z+s*.111],[.135,1.108,z+s*.077]])
     tube(0x101d36,.002,[[.094,.96,z+s*.13],[.08,1.012,z+s*.135],[.089,1.071,z+s*.134],[.112,1.101,z+s*.115]])
   }
   for(const [y,x] of [[.609,.057],[.676,.077],[.764,.097],[.88,.11]]){
     const path=[-1,-.7,0,.7,1].map(t=>[x+.012*t*t,y+.006*t*t,z+t*.14])
     tube(0x0e1a32,.0025,path)
     tube(0x405679,.0013,path.map(([u,v,w])=>[u,v-.003,w]))
   }
   layer('belt')
   for(const s of [-1,1]){
     const strap=new T.BufferGeometry()
     const points=[[.128,.427,.208],[.076,.517,.186],[.032,.521,.15],[-.015,.522,.106],[-.069,.519,.025]]
     const positions=[],uv=[],idx=[]
     for(const [i,[x,y,d]] of points.entries()){
       positions.push(x-.019,y,z+s*(d+.015),x+.019,y,z+s*(d-.015))
       uv.push(0,i*.1,1,i*.1)
       if(i)idx.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)
     }
     if(s<0)idx.reverse()
     strap.setIndex(idx)
     strap.setAttribute('position',new T.Float32BufferAttribute(positions,3))
     strap.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
     strap.computeVertexNormals()
     add(strap,ink,0,0,0)
     b(chrome,.131,.43,z+s*.208,.042,.06,.022,.006)
   }
   b(chrome,-.067,.521,z+.03,.047,.009,.06,.004)
   b(dark,-.068,.527,z-.021,.055,.021,.054,.007)
   b(chrome,-.068,.54,z-.023,.048,.009,.042,.004)
   b(ink,-.068,.546,z-.024,.031,.004,.024,.002)
   layer('shell')
   form(polymer,z,[
     [.37,.205,.05,.29],[.429,.219,.068,.338],[.54,.235,.064,.374],
     [.65,.25,.07,.401],[.708,.261,.071,.416],[.742,.27,.068,.419],
     [.792,.276,.062,.431],[.9,.286,.059,.445],[.968,.296,.055,.441],
     [1.032,.295,.053,.397],[1.079,.282,.049,.35],[1.1,.26,.036,.29]
   ])
   // Raised perimeter surrounds the inset carrier, leaving the back accessible.
   for(const s of [-1,1]){
     b(pearl,.318,.865,z+s*.186,.033,.236,.042,.015,-.115)
     b(ink,.326,.865,z+s*.167,.021,.211,.011,.004,-.115)
     b(ink,.327,.871+s*.103,z,.023,.012,.338,.004,-.115)
     b(pearl,.314+s*.013,.871+s*.117,z,.034,.029,.391,.013,-.115)
   }
   for(const s of [-1,1])b(ink,.31,.741,z+s*.064,.031,.05,.02,.009)
   layer('carrier')
   for(const y of [.78,.964])b(ink,.312,y,z,.015,.027,.335,.007,-.115)
   for(const s of [-1,1]){
     b(chrome,.301,.87,z+s*.144,.014,.207,.016,.004,-.115)
     b(ink,.312,.872,z+s*.147,.015,.18,.041,.007,-.115)
     for(const t of [-1,1])add(new T.CylinderGeometry(.004,.004,.004,10).rotateZ(Math.PI/2),chrome,.337+t*.011,.871+t*.098,z+s*.158)
   }
   layer('tray')
   b(ink,.314,.603,z,.018,.207,.358,.009,-.115)
   b(pearl,.322,.604,z,.016,.198,.35,.008,-.115)
   if(!coarse)trayInsert({add},z)
   b(0xe2e5e4,.33,.604,z,.004,.173,.316,.002,-.115)
   for(const s of [-1,1])b(chrome,.312,.518,z+s*.183,.021,.054,.016,.005,-.115)
   layer('pocket')
   b(ink,.34,.694,z,.025,.031,.068,.009)
   b(chrome,.352,.694,z,.008,.016,.046,.004)
   for(const s of [-1,1]){
     b(chrome,.284,.487,z+s*.18,.029,.079,.016,.007,-.66)
     disk(ink,.319,.502,z+s*.182,.017,.023)
     disk(chrome,.319,.502,z+s*.195,.008,.004)
   }
   b(0xe4decf,.295,.445,z-.047,.012,.087,.161,.005,-.16)
   b(accent,.305,.466,z-.047,.006,.015,.156,.003)
   form(navy,z,[[.347,.269,.037,.298],[.357,.282,.049,.346],[.416,.296,.064,.353],[.448,.305,.053,.35]])
   tube(trim,.005,[[.29,.448,z-.169],[.322,.449,z-.122],[.332,.449,z],[.322,.449,z+.122],[.29,.448,z+.169]])
   layer('loom')
   const feed=Math.sign(z)
   b(ink,.218,.298,z+feed*.083,.043,.028,.046,.008)
   b(chrome,.22,.296,z+feed*.083,.046,.031,.009,.003)
   for(const s of [-1,1]){
     b(ink,.222,.3,z+s*.135,.035,.035,.042,.008)
     b(chrome,.223,.3,z+s*.135,.039,.039,.011,.004)
   }
   const side=Math.sign(z)
   for(const [x,y] of [[.22,.386],[.24,.57],[.265,.788]]){
     b(ink,x,y,z+side*.135,.035,.022,.046,.006)
     b(chrome,x,y,z+side*.135,.039,.008,.048,.003)
   }
 }
 layer('arms')
 for(const z of [-.474,0,.474]){
   form(chrome,z,[[.372,.146,.062,.028],[.414,.144,.074,.039],[.534,.119,.048,.031],[.617,.101,.051,.031]])
   disk(ink,.108,.612,z,.037,.048)
   disk(chrome,.108,.612,z,.021,.054)
   form(ink,z,[[-.259,.621,.02,.035],[-.25,.622,.04,.051],[-.222,.621,.049,.057],[-.06,.625,.048,.051],[.103,.617,.06,.053],[.154,.614,.033,.044]],true)
   form(0x44596e,z,[[-.26,.636,.019,.035],[-.251,.643,.028,.052],[-.226,.648,.031,.058],[-.134,.651,.028,.057],[.05,.649,.025,.053],[.119,.645,.024,.051],[.136,.639,.016,.037]],true)
   b(chrome,-.196,.621,z,.055,.012,.055,.005)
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
 geo.rotateY(Math.PI/2);geo.translate(.021,0,0)
 const mat=new T.MeshStandardMaterial({map:monitor,emissiveMap:monitor,emissive:0x171717,roughness:.35})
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
// Cross-section in lateral distance and height. Both skins use the same
// stations, including the joins at the shoulder and crown.
const section=[
 [1.32,0],[1.34,.18],[1.39,.4],[1.425,.66],[1.45,.86],[1.46,1.035],
 [1.45,1.21],[1.43,1.4],[1.385,1.57],[1.35,1.736],[1.265,1.875],
 [1.15,2.016],[.91,2.081],[.64,2.116],[.42,2.143],[.21,2.162],[0,2.168]
]
const profileAt=y=>{
 if(y<=0)return section[0][0]
 const i=section.findIndex(p=>p[1]>=y)
 const [z,a]=section[i-1],[w,b]=section[i]
 return z+(w-z)*(y-a)/(b-a)
}
const skin=(z,y)=>[z+.085*Math.min(1,z/.63),y+.085*Math.max(0,(y-1.15)/1.018)]
function strip(bat,rows,color,side){
 const positions=[],indices=[],uv=[]
 const count=rows[0].length
 for(const [i,row] of rows.entries())for(const [j,p] of row.entries()){
   positions.push(...p)
   uv.push(p[0],p[1])
   if(!i||!j)continue
   const end=i*count+j
   indices.push(end-count-1,end-count,end,end-count-1,end,end-1)
 }
 if(side>0)indices.reverse()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(indices)
 geo.computeVertexNormals()
 bat.add(geo,color,0,0,0)
}
// Follow the same cross-section on the pressure skin, door liner and fittings.
// Coordinates in the door group are relative to the original deck anchor.
export function cabinDoor(group,node){
 const [,lateral,base]=node.pos
 const [width,,height]=node.size
 const side=Math.sign(lateral)
 const bat=batch()
 bat.layer('door')
 function panel(color,x,y,w,h,r,offset){
   const rows=[]
   const radius=Math.min(r,w/2,h/2)
   const half=h/2-radius
   for(let i=0;i<=48;i++){
     const t=Math.sin((i/48-.5)*Math.PI)*h/2
     const corner=Math.max(0,Math.abs(t)-half)
     const span=w/2-radius+Math.sqrt(Math.max(0,radius*radius-corner*corner))
     const level=base+y+t
     const radiusAtLevel=profileAt(level)
     const z=side*(radiusAtLevel+offset)-lateral
     const localY=offset>=.085?skin(radiusAtLevel,level)[1]-base:y+t
     rows.push([[x-span,localY,z],[x+span,localY,z]])
   }
   strip(bat,rows,color,side)
 }
 // The jamb closes the full rectangular cutout behind the rounded seal.
 for(const face of [-1,1]){
   const outside=face===1
   const depth=outside?.085:0
   const surface=(color,x,y,w,h,r,relief)=>panel(color,x,y,w,h,r,depth+face*relief)
   surface(0xaab9c5,0,height/2,width,height,0,0)
   surface(0x425160,0,height/2,width-.014,height-.018,.093,.003)
   surface(0x899aa8,0,height/2,width-.031,height-.035,.086,.006)
   surface(outside?0xd4dce3:0xd9dedf,0,height/2,width-.052,height-.057,.08,.009)
   const eye=height>1?1.31:height*.666
   surface(0x8797a5,0,eye,.287,.365,.126,.012)
   surface(0xf1efea,0,eye,.274,.35,.12,.015)
   surface(0x384a5c,0,eye,.222,.296,.1,.018)
   surface(0x87bbd6,0,eye,.202,.273,.095,.021)
   const handle=height>1?.96:.319
   surface(0x758799,0,handle,width*.64,.122,.047,.013)
   surface(0x304253,0,handle,width*.59,.094,.04,.016)
   const latch=bat.b(outside?0xb6c3cb:0xd96735,0,handle,0,width*.48,.044,.041,.015)
   const pos=latch.attributes.position
   for(let i=0;i<pos.count;i++){
     const z=profileAt(base+pos.getY(i))+depth+face*.034
     pos.setZ(i,pos.getZ(i)+side*z-lateral)
   }
   surface(0x778b99,0,.048,width-.117,.033,.009,.015)
   if(height>1){
     surface(0x8798a7,0,.39,width*.72,.29,.031,.012)
     surface(0xb6c2cc,0,.39,width*.7,.267,.024,.014)
     for(let i=0;i<6;i++)surface(0x718494,0,.316+i*.027,width*.57,.009,.003,.016)
   }
 }
 // Close the door edges so they remain solid in isolation and cutaway.
 const edges=[base,...section.map(p=>p[1]).filter(y=>y>base&&y<base+height),base+height]
 const edgeAt=(x,y)=>{
   const z=profileAt(y)
   const [outer,level]=skin(z,y)
   return [[x,y-base,side*z-lateral],[x,level-base,side*outer-lateral]]
 }
 for(const x of [-width/2,width/2])strip(bat,edges.map(y=>edgeAt(x,y)),0x647789,side)
 for(const y of [base,base+height])strip(bat,[edgeAt(-width/2,y),edgeAt(width/2,y)],0x647789,side)
 const fitted=bat.finish()
 for(const mesh of [...fitted.children]){
   mesh.material.side=T.DoubleSide
   if(mesh.material.userData.initial===0x87bbd6){
     const {position,uv}=mesh.geometry.attributes
     const eye=height>1?1.31:height*.666
     for(let i=0;i<position.count;i++)uv.setXY(i,.5+position.getX(i)/.202,.5+(position.getY(i)-eye)/.273)
     mesh.material.map=windowMap
     mesh.material.color.set(0xffffff)
     mesh.material.userData.initial=0xffffff
     mesh.material.roughness=.19
   }else finishSurface(mesh.material,'fitting',mesh.geometry)
   group.add(mesh)
 }
}

// Share the installed cabin surfaces with the open engineering model.
export function cutawayShell(interior,context){
 interior.traverse(mesh=>{
   if(!mesh.isMesh||!['wall-1','carpet','wallSill1','wallSill-1'].includes(mesh.userData.part))return
   const copy=mesh.clone()
   copy.material=mesh.material.clone()
   const part=mesh.userData.part
   if(part.startsWith('wall')&&copy.material.isMeshStandardMaterial)panelLight(copy.material,part)
   if(part==='carpet'&&copy.material.userData.initial===0x203257)panelLight(copy.material,part)
   copy.material.userData.initial=copy.material.color.getHex()
   context.add(copy)
 })
 const bat=batch()
 bat.layer('edge')
 profile(bat,[[1.32,0],[1.34,.18],[1.425,.18],[1.405,0]],-.08,15.36,1,0x91a2b1)
 bat.b(0x566b7e,7.6,.183,1.381,15.36,.014,.097,.006)
 const edge=bat.finish()
 for(const mesh of [...edge.children])context.add(mesh)
}

function envelope(bat,extras,model,rows,s){
 const {layer,b}=bat
 const min=-.08,max=15.28
 const doors=Object.values(model.nodes).filter(n=>n.kind==='Doors'&&Math.sign(n.pos[1])===s).sort((a,b)=>a.pos[0]-b.pos[0])
 const windows=rows.map(row=>row.pos[0]).filter(x=>doors.every(d=>Math.abs(d.pos[0]-x)>d.size[0]/2+.207))
 const wall=section.slice(0,12)
 const roof=section.slice(11)
 const line=(x,points,outer=false)=>points.map(([z,y])=>{
   const [w,h]=outer?skin(z,y):[z,y]
   return [x,h,w*s]
 })
 const wallPart='wall'+s
 layer(wallPart)
 const span=(a,b,points)=> {
   strip(bat,[line(a,points),line(b,points)],0xc8d1d5,s)
   strip(bat,[line(a,points,true),line(b,points,true)],0x9dabb9,-s)
 }
 // Split both skins at the actual door limits, including the overwing exits.
 const paintWall=(a,b,points)=>{
   let start=a
   for(const door of doors){
     const [x,,low]=door.pos
     const [width,,height]=door.size
     const left=x-width/2,right=x+width/2
     if(right<=a||left>=b)continue
     if(left>start)span(start,left,points)
     const high=low+height
     if(low>0){
       layer('wallSill'+s)
       span(left,right,[...wall.filter(p=>p[1]<low),[profileAt(low),low]])
       layer(wallPart)
     }
     span(left,right,[[profileAt(high),high],...wall.filter(p=>p[1]>high)])
     start=right
   }
   if(start<b)span(start,b,points)
 }
 let prev=min
 const y0=.832,y1=1.238
 const base=[...wall.filter(p=>p[1]<y0),[profileAt(y0),y0]]
 const top=[[profileAt(y1),y1],...wall.filter(p=>p[1]>y1)]
 for(const x of windows){
   const left=x-.207,right=x+.207
   paintWall(prev,left,wall)
   paintWall(left,right,base)
   paintWall(left,right,top)
   const opening=[]
   for(let k=0;k<=32;k++){
     const t=k*Math.PI/32
     const y=1.035-.162*Math.cos(t)
     const width=.116*Math.pow(Math.sin(t),.47)
     opening.push([y,width])
   }
   for(const outer of [false,true]){
     for(const side of [-1,1]){
       const boundary=opening.map(([y])=>[x+side*.207,y,profileAt(y)])
       const edge=opening.map(([y,w])=>[x+side*w,y,profileAt(y)])
       const lower=boundary[0],upper=boundary.at(-1)
       const points=[[lower[0],y0,profileAt(y0)],...boundary,[upper[0],y1,profileAt(y1)]]
       const hole=[[x,y0,profileAt(y0)],...edge,[x,y1,profileAt(y1)]]
       const convert=arr=>arr.map(([a,h,z])=>line(a,[[z,h]],outer)[0])
       strip(bat,[convert(points),convert(hole)],outer?0x9dabb9:0xc8d1d5,s*side*(outer?-1:1))
     }
   }
   const border=[...opening,...opening.slice(1,-1).reverse().map(([y,w])=>[y,-w]),opening[0]]
   const ring=(scale,offset)=>border.map(([y,w])=>[x+scale*w,1.035+(y-1.035)*scale,s*(profileAt(y)+offset)])
   strip(bat,[ring(1.34,-.002),ring(1.25,-.016),ring(1.1,-.021),ring(1,-.002)],0xe6e6e1,s)
   strip(bat,[ring(1,-.002),ring(.94,.024),ring(.9,.053)],0xa9b8c2,s)
   strip(bat,[ring(.9,.053),ring(.91,.059),ring(1,.085)],0x475869,s)
   strip(bat,[ring(1.13,.086),ring(1.06,.091),ring(1,.085)],0x76899b,s)
   const points=ring(.925,.062)
   const geo=new T.BufferGeometry()
   const pos=[x,1.035,s*1.522],uv=[.5,.5],idx=[]
   for(const [i,p] of points.entries()){
     pos.push(...p)
     uv.push(.5+(p[0]-x)/.232,.5+(p[1]-1.035)/.326)
     if(i)idx.push(0,i,i+1)
   }
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   geo.setIndex(idx)
   const glass=new T.Mesh(geo,new T.MeshBasicMaterial({map:windowMap,side:T.DoubleSide,transparent:true,opacity:.87,depthWrite:false}))
   glass.userData.part=wallPart
   glass.raycast=()=>{}
   extras.add(glass)
   b(0x73818d,x,1.228,s*1.431,.168,.013,.026,.006)
   b(0xd8deda,x,1.215,s*1.424,.102,.018,.025,.006)
   b(0xb0b8bc,x,.871,s*1.43,.067,.013,.017,.006)
   prev=right
 }
 paintWall(prev,max,wall)
 for(const x of [min,max]){
   strip(bat,[line(x,wall),line(x,wall,true)],0x687789,s)
 }
 b(0x677785,7.6,.068,s*1.319,15.36,.111,.031,.01)
 let railStart=min
 for(const door of doors){
   const end=door.pos[0]-door.size[0]/2
   b(0x97a6b1,(railStart+end)/2,.643,s*1.419,end-railStart,.032,.032,.012)
   railStart=end+door.size[0]
 }
 b(0x97a6b1,(railStart+max)/2,.643,s*1.419,max-railStart,.032,.032,.012)
 const seam=wall.slice(1).map(([z,y])=>[z-.001,y])
 for(const x of windows){
   const edge=x-.395
   if(doors.some(d=>Math.abs(d.pos[0]-edge)<d.size[0]/2))continue
   strip(bat,[line(edge,seam),line(edge+.004,seam)],0x83909c,s)
 }
 for(const row of rows){
   const x=row.pos[0]
   b(0x546577,x-.385,.364,s*1.374,.004,.515,.009)
   b(0x647889,x-.13,.22,s*1.38,.423,.206,.021,.008)
 }
 const lip=[wall.at(-1)]
 strip(bat,[[...line(min,lip),...line(min,lip,true)],[...line(max,lip),...line(max,lip,true)]],0x60758a,s)
 layer('roof'+s)
 strip(bat,[line(min,roof,true),line(max,roof,true)],0x9dabb9,-s)
 for(let k=0;k<12;k++){
   const x=min+k*1.28
   strip(bat,[line(x,roof),line(x+1.273,roof)],0xe1e3df,s)
 }
 for(const x of [min,max])strip(bat,[line(x,roof),line(x,roof,true)],0x687789,s)
 layer('bins'+s)
 // The short shoulder return remains visible in the open section.
 const cove=[[1.38,1.55],[1.35,1.736],[1.265,1.875],[1.15,2.016],[.91,2.081],[.64,2.116],[.53,2.109]]
 strip(bat,[line(min,cove),line(max,cove)],0xc7d3d8,s)
 profile(bat,[[.445,2.078],[.47,2.116],[.585,2.112],[.614,2.032],[.515,2.002],[.492,2.067]],min,max-min,s,0x73818c)
 b(0xeaf4ff,7.6,2.087,s*.438,15.33,.014,.023,.005)
 b(0x7d9cde,7.6,2.091,s*.455,15.33,.012,.011,.003)
}

export function interior(model){
 const shell=new T.Group(),extras=new T.Group()
 const bat=batch(),{b,layer}=bat
 const rows=Object.values(model.nodes).filter(n=>n.kind==='Seats'&&n.pos[1]<0)
 layer('carpet')
 b(0x203257,7.6,.007,0,15.36,.01,2.66)
 b(0x5d6c7e,7.6,-.033,0,15.36,.066,2.695)
 for(const s of [-1,1])profile(bat,[[1.315,.01],[1.402,.01],[1.409,-.023],[1.381,-.067],[1.298,-.098],[1.248,-.066]],-.08,15.36,s,0x80909b)
 for(const s of [-1,1]){
   layer('carpet')
   for(const row of rows){
     const x=row.pos[0]
     for(const side of [.52,1.02]){
       for(const dx of [-.196,.196])b(0x232f39,x+dx,.014,s*side,.094,.003,.076,.001)
     }
     b(0x566b7e,x-.196,-.064,s*.547,.07,.047,.063,.008)
     for(const line of [1.06,1.12]){
       const y=line===1.06?-.236:-.19
       b(0x647888,x+.09,y,s*line,.037,.05,.052,.009)
       b(0x8796a2,x+.09,y/2-.034,s*line,.024,-y-.068,.019)
     }
   }
   for(const z of [.225,.236])b(0x6486b6,7.6,.013,s*z,15.25,.002,.004)
   for(const z of [.52,1.02]){
     b(0x1e2d3a,7.6,.012,s*z,15.28,.004,.057)
     b(0x657580,7.6,.014,s*z,15.28,.004,.034)
   }
   envelope(bat,extras,model,rows,s)
   layer("bins"+s)
   // Continuous coves, individual curved bin fronts and recessed release handles.
   const binStart=rows[0].pos[0]-.49,binEnd=rows.at(-1).pos[0]+.49
   const count=9,bay=(binEnd-binStart)/count
   profile(bat,[[1.28,1.52],[1.15,1.42],[.79,1.49],[.61,1.62],[.59,1.85],[.72,2.04],[1.29,1.92]],binStart+.008,binEnd-binStart-.016,s,0x657686)
   for(let i=0;i<count;i++){
     const x=binStart+i*bay
     const curve=[[1.24,1.52],[1.14,1.425],[.81,1.475],[.68,1.52]]
     for(let k=0;k<=44;k++){
       const a=-1.02+k*1.836/44
       curve.push([.709-.178*Math.cos(a),1.774+.29*Math.sin(a)])
     }
     curve.push([.74,2.027],[1.24,1.95])
     profile(bat,curve,x-.004,bay-.009,s,0xdde1e4)
     b(0x536375,x+bay/2,1.659,s*.544,.182,.053,.04,.009)
     b(0x233343,x+bay/2,1.659,s*.522,.161,.039,.009,.004)
     b(0xa8b2ba,x+bay/2,1.652,s*.522,.15,.027,.014,.006)
   }
   // Molded fascia covers the service panel mounts above the vents.
   profile(bat,[[.578,1.604],[.566,1.528],[.574,1.491],[.59,1.467],[.644,1.459],[.656,1.6]],binStart-.007,binEnd-binStart+.014,s,0xdde1e4)
   // Service channel beneath the bin supports the flush vent plates.
   const boundaries=[binStart,...rows.slice(1).map((row,i)=>(rows[i].pos[0]+row.pos[0])/2),binEnd]
   for(const [i,row] of rows.entries()){
     const start=boundaries[i],end=boundaries[i+1],x=row.pos[0]
     for(const [a,b] of [[start,x-.374],[x+.374,end]])profile(bat,[[.614,1.58],[.62,1.51],[.688,1.437],[1.064,1.437],[1.09,1.53]],a,b-a,s,0xc4d1dc)
     b(0x3f5261,x,1.463,s*.84,.749,.044,.503,.012)
     b(0xb1bfc6,x,1.477,s*.84,.747,.036,.5,.012)
   }
   for(const [i,row] of rows.entries()){
     const sign=paint(192,56,c=>{
       c.fillStyle='#243647';c.fillRect(0,0,192,56)
       c.fillStyle='#fff';c.font='bold 34px Arial';c.fillText(String(i+1),14,40)
       c.font='bold 22px Arial';c.fillText(s<0?'A   B':'C   D',88,36)
     })
     const label=new T.Mesh(new T.PlaneGeometry(.144,.042),new T.MeshBasicMaterial({map:sign}))
     label.position.set(row.pos[0]+.145,1.553,s*.565)
     label.rotation.y=s>0?Math.PI:0
     label.userData.part='bins'+s
     extras.add(label)
   }
   for(let i=0;i<count;i++){
     const x=binStart+(i+.5)*bay
     b(0xfdf7e7,x,1.417,s*1.139,bay-.019,.014,.076,.006)
     b(0xeaf4ff,x,1.49,s*.674,bay-.024,.013,.018,.005)
   }
 }
 layer("ends")
 const contour=[...section,...section.slice(0,-1).reverse().map(([z,y])=>[-z,y])]
 const shape=new T.Shape(contour.map(([z,y])=>new T.Vector2(-z,y)))
 for(const x of [-.08,15.28]){
   const cap=new T.ExtrudeGeometry(shape,{depth:.026,bevelEnabled:false})
   cap.rotateY(Math.PI/2)
   bat.add(cap,0xc0c9cc,x-.013,0,0)
   const face=x<1?x+.022:x-.022
   b(0x687987,face,.986,0,.028,1.972,.732,.012)
   for(const z of [-.34,.34])b(0xa6b4bb,face,.999,z,.034,1.99,.03,.009)
   for(let i=-9;i<=9;i++)b(0x52677c,face,.972,i*.032,.03,1.894,.028,.009)
 }
 const fitted=bat.finish()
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
   if([0xe1e3df,0xdde1e4,0xc8d1d5].includes(m.material.userData.initial))m.material.emissive.set(0x252739)
   if(m.material.userData.initial===0xfdf7e7)m.material.emissive.set(0xffebd5)
   if(m.material.userData.initial===0xeaf4ff)m.material.emissive.set(0xebf6ff)
   if(m.material.userData.initial===0x7d9cde)m.material.emissive.set(0x89afff)
   if(m.userData.part.startsWith("wall")||m.userData.part.startsWith("roof")||m.userData.part.startsWith("bins"))m.material.side=T.DoubleSide
 }
 shell.add(fitted,extras)
 return shell
}
