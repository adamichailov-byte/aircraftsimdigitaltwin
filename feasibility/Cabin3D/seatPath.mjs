// Deck metres. Local coordinates are relative to the pair's mounting point.
// The two input lanes run inside the inboard front leg.
export const leg={foot:[-.196,.25,.048],head:[-.106,.25,.31],angle:Math.atan2(.09,.262)}
export const screenTilt=-.115
export const radius=.004
export function socket(kind,medium,side=1){
 if(kind==='input')return [-.19,medium==='data'?.026:-.026,.246]
 if(kind==='output')return [.19,side*(medium==='data'?.12:.078),.246]
 if(kind==='USB')return [-.047,0,0]
 const x=-.049,h=-.024
 return [x*Math.cos(screenTilt)-h*Math.sin(screenTilt),medium==='data'?.041:-.041,
         x*Math.sin(screenTilt)+h*Math.cos(screenTilt)]
}

// Round corners with a bounded quadratic fillet. Preserve the terminal tangents.
export function rounded(points,limit=.023,steps=4){
 const result=[points[0]]
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
 for(let i=1;i<points.length-1;i++){
   const a=points[i-1],b=points[i],c=points[i+1]
   const before=length(a,b),after=length(c,b)
   if(before<1e-8||after<1e-8)continue
   const r=Math.min(limit,before*.4,after*.4)
   const start=lerp(b,a,r/before),end=lerp(b,c,r/after)
   for(let j=0;j<=steps;j++){
     const t=j/steps
     result.push(lerp(lerp(start,b,t),lerp(b,end,t),t))
   }
 }
 result.push(points.at(-1))
 return result
}

export function seatPath(edge,devices,nodes){
 const a=devices[edge.source],b=devices[edge.target]
 const host=b?.host
 if(!host)return
 const origin=nodes[host].pos
 const sign=-Math.sign(origin[1])
 const data=edge.medium==='data'
 const local=p=>p.map((v,i)=>v-origin[i])
 const world=p=>p.map((v,i)=>v+origin[i])
 const sections=[]
 const add=(owner,points,flex=false)=>sections.push({owner,flex,points:points.map(world)})
 const join=(left,right,from,to)=>add(left,[from,to],right)
 if(!a.host){
   const lane=sign*(data?.218:.234)
   const foot=[-.196,lane,.024]
   const entry=[-.196,lane,-.016]
   const floor=data?-.236:-.19
   const trunk=Math.sign(origin[1])*(data?1.06:1.12)
   const [x,y,z]=a.center
   const branch=origin[0]+entry[0]
   const corridor=[[x,y,z],[x,y,floor],[x,trunk,floor],[branch,trunk,floor],
     [branch,origin[1]+lane,floor],world(entry)]
   add('deck',rounded(corridor,.044).map(local))
   join('deck','frame',entry,foot)
   const port=socket('input',edge.medium)
   const top=[-.143,lane,.202]
   const plug=[-.215,port[1],.246]
   add('frame',rounded([foot,[-.196,lane,.048],top,[-.143,lane,.243],
     [-.218,lane,.246],[-.218,sign*.16,.246],[-.218,port[1],.246],plug],.014))
   join('frame',b.id,plug,port)
 }else{
   const target=local(b.center)
   const side=Math.sign(target[1])
   const usb=b.id.startsWith('USB-')
   const port=socket('output',edge.medium,side)
   const start=[.211,port[1],.246]
   const lane=target[1]+side*(data?.143:.126)
   const corner=[.216,lane,.354]
   const base=[.218,lane,.39]
   const end=socket(usb?'USB':'IFE',edge.medium).map((v,i)=>v+target[i])
   const tail=[end[0]-(usb?.013:.019),end[1],end[2]]
   add(a.id,[port,start])
   join(a.id,'frame',start,[.222,port[1],.258])
   add('frame',rounded([[.222,port[1],.258],[.222,port[1],.299],[.222,lane,.299],corner],.019))
   join('frame','shell',corner,base)
   const rise=usb?.741:.847
   const fork=[.26,lane,.711]
   const riser=rounded([base,[.222,lane,.442],[.24,lane,.57],fork],.015)
   add('shell',[...riser,...rounded([fork,[.27,lane,rise],[.27,tail[1],rise],tail],.014).slice(1)])
   join('shell',b.id,tail,end)
 }
 return {host,sections,points:sections.flatMap((s,i)=>s.points.slice(i?1:0))}
}
