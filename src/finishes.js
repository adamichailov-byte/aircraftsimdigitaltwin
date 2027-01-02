import * as T from 'three'

// Repeatable, tileable height fields. Differentiate across the wrapped boundary
// so seams don't show up in the normal map under grazing light.
const library=new Map()
function grain(kind){
 if(library.has(kind))return library.get(kind)
 const n=128,heights=new Float32Array(n*n),albedo=new Uint8Array(n*n*4),normals=new Uint8Array(n*n*4)
 const carpet=kind==='carpet',woven=kind==='belt',leather=kind==='trim'
 let seed=4737
 for(let i=0;i<heights.length;i++){
   seed=seed*16807%2147483647
   const x=i%n,y=Math.floor(i/n)
   const yarn=Math.cos(x*Math.PI/2)*Math.cos(y*Math.PI/2)
   heights[i]=seed/2147483647-.5+(woven?.56*yarn:carpet?.25*Math.sin(x*Math.PI/2):0)
 }
 const h=(x,y)=>heights[(y&127)*n+(x&127)]
 for(let i=0;i<heights.length;i++){
   const x=i%n,y=Math.floor(i/n)
   const tone=Math.min(255,(carpet?210:leather?241:248)+h(x,y)*(carpet?67:leather?26:12))
   albedo.set([tone,tone,tone,255],i*4)
   const u=h(x-1,y)-h(x+1,y),v=h(x,y-1)-h(x,y+1),scale=127/Math.hypot(u,v,1)
   normals.set([128+u*scale,128+v*scale,128+scale,255],i*4)
 }
 function texture(data){
   const t=new T.DataTexture(data,n,n)
   t.wrapS=t.wrapT=T.RepeatWrapping
   t.generateMipmaps=true
   t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
   t.anisotropy=4;t.needsUpdate=true
   return t
 }
 const map=texture(albedo),normalMap=texture(normals)
 map.colorSpace=T.SRGBColorSpace
 library.set(kind,{map,normalMap})
 return library.get(kind)
}
export function finishSurface(mat,part,geometry){
 const fabric=['trim','carpet','belt'].includes(part)
 const metal=mat.metalness>.3
 const kind=fabric?part:metal?'metal':'satin'
 Object.assign(mat,grain(kind))
 const strength={trim:.24,belt:.45,carpet:.64,metal:.07,satin:.055}[kind]
 mat.normalScale.setScalar(strength)
 mat.roughness={trim:.52,belt:.83,carpet:.96,metal:.32,satin:.48}[kind]
 // Project in metres, including on the merged geometry of the floor.
 const {position:p,normal,uv}=geometry.attributes
 const density=part==='carpet'?5:part==='trim'?11:6
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const vertical=Math.abs(normal.getY(i))>.7
   uv.setXY(i,(Math.abs(normal.getX(i))>.7?z:x)*density,(vertical?z:y)*density*(metal?7:1))
 }
}

// Approximate diffuse occlusion by projecting nearby cushion and frame
// volumes onto the normal hemisphere. Store the result in vertex colour.
export function seatOcclusion(geo,part){
 const {position:p,normal:n}=geo.attributes
 const colors=new Float32Array(p.count*3)
 const spheres=[[.155,.992,0,.094],[.14,.755,0,.13],[.116,.58,0,.11],[-.06,.44,0,.16],
   [.108,.625,-.22,.052],[.108,.625,.22,.052],[.31,.86,0,.085]]
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)-Math.sign(p.getZ(i))*.25
   let light=.74+.26*Math.min(1,y/.48)
   for(const [a,b,c,r] of spheres){
     const dx=a-x,dy=b-y,dz=c-z,d2=dx*dx+dy*dy+dz*dz
     const facing=dx*n.getX(i)+dy*n.getY(i)+dz*n.getZ(i)
     if(facing>0&&d2>.00001)light*=1-.52*Math.min(1,r*r/d2)*facing/Math.sqrt(d2)
   }
   if(part==='trim'&&y>.864&&y<.94)light*=.75
   colors.fill(Math.max(.34,light),3*i,3*i+3)
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
}

// An indoor HDR panorama for reflections, generated in linear light. Three
// filters this once for the roughness levels used by the cabin materials.
export function cabinEnvironment(){
 const width=256,height=128,pixels=new Uint16Array(width*height*4)
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
   const elevation=Math.PI*((j+.5)/height-.5),azimuth=2*Math.PI*((i+.5)/width-.5)
   const y=Math.sin(elevation),z=Math.sin(azimuth)*Math.cos(elevation)
   const sky=Math.max(0,y),window=Math.abs(z)>.48&&Math.abs(y-.04)<.25&&Math.cos(azimuth*18)>.14?4:0
   const cove=y>0?6*Math.exp(-160*(Math.abs(z)-y*.52)**2):0
   const values=[.12+sky*.53+window+cove*.62,.14+sky*.61+window*1.04+cove*.79,.19+sky*.74+window*1.13+cove,1]
   for(let k=0;k<4;k++)pixels[(j*width+i)*4+k]=T.DataUtils.toHalfFloat(values[k])
 }
 const map=new T.DataTexture(pixels,width,height,T.RGBAFormat,T.HalfFloatType)
 map.mapping=T.EquirectangularReflectionMapping
 map.magFilter=map.minFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

// Static light spill in the assembled cabin, evaluated on the panel itself.
// No fog, light shafts or screen-space effects.
export function panelLight(mat,part){
 if(mat.userData.initial===0x9dabb9)return
 const roof=part.startsWith('roof')
 const bins=part.startsWith('bins')
 mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 cabinPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n cabinPoint=position;')
   shader.fragmentShader='varying vec3 cabinPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     float side=abs(cabinPoint.z);
     float height=cabinPoint.y;
     float bay=abs(fract((cabinPoint.x+.08)/1.28)-.5);
     ${roof?`
       float wash=exp(-5.5*abs(side-.435));
       outgoingLight=outgoingLight*vec3(.84,.90,1.)+vec3(.16,.19,.26)+vec3(.64,.76,1.05)*wash;
       outgoingLight*=1.-.26*smoothstep(.48,.50,bay);
     `:part==='carpet'?`
       float shade=smoothstep(.16,.49,side);
       outgoingLight*=1.-.49*shade;
     `:bins?`
       float top=smoothstep(1.68,2.05,height);
       float rim=exp(-8.*abs(height-1.51));
       outgoingLight*=vec3(.78,.85,1.)*(.85+.15*top);
       outgoingLight+=diffuseColor.rgb*(vec3(.32,.48,.91)*top+vec3(.43,.43,.48)*rim);
     `:`
       float station=cabinPoint.x-step(7.9,cabinPoint.x)*.46;
       float dx=abs(fract((station-2.54)/.79+.5)-.5);
       float halo=exp(-12.*dx*dx-16.*pow(abs(height-1.035),2.))
         *smoothstep(2.,2.4,cabinPoint.x)*(1.-smoothstep(12.63,13.,cabinPoint.x));
       float strip=exp(-9.*abs(height-1.415));
       outgoingLight*=.43+.23*smoothstep(.2,1.2,height);
       outgoingLight+=diffuseColor.rgb*(vec3(.81,.61,.37)*strip+vec3(.57,.47,.32)*halo);
     `}
     #include <opaque_fragment>`)
 }
 mat.customProgramCacheKey=()=>roof?'crown':bins?'locker':part==='carpet'?'pile':'lining'
}
