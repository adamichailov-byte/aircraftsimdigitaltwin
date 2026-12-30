import {rounded} from './seatPath.mjs'

// PSU attachments in deck axes, relative to the panel centre.
export function fitting(kind,index){
 const side=index?1:-1
 switch(kind){
   case 'vent':return [-.13,side*.115,.092]
   case 'lamp':return [.035,side*.115,.119]
   case 'call':return [.143,side*.115,.097]
   case 'mask':return [.27,side*.115,-.211]
   case 'lid':return [.19,.174,.119]
 }
}
export function servicePath(kind,index){
 const end=fitting(kind,index)
 const [x,y,z]=end
 if(kind==='vent')return [[x,y,.134],end]
 if(kind==='mask')return [[.276,y,.094],[.286,y,.071],[.266,y,.026],[.241,y,-.024],
   [.245,y,-.079],[.286,y,-.15],end]
 if(kind==='lid')return [[.19,.174,.119],[.19,.174,.136],[.202,.174,.136],[.202,.174,.06]]
 return rounded([[x,0,.119],[x,0,.136],[x,y,.136],end],.009)
}
export function psuRoute(edge,row){
 const {source,target,medium}=edge
 const index=row.seats.findIndex(s=>Object.values(s).includes(source)||Object.values(s).includes(target))
 const kind=medium==='oxygen'?'mask':medium==='call'?'call':medium==='release'?'lid':'lamp'
 const local=servicePath(kind,index)
 const world=local.map(p=>p.map((v,i)=>v+row.center[i]))
 return {kind,index,world,local}
}
