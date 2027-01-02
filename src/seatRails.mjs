import {leg} from './seatPath.mjs'

// RA-52 demo design, both configurations. Keep the CPACS span intact.
// A single rail-line operation covers the source and both modeled continuations.
export const railIDs=['L2','L1','R1','R2'].map(lane=>'Fuselage_paxRail'+lane)
const lanes={A:'L2',B:'L1',C:'R1',D:'R2'}
const round=x=>Math.round(x*1e6)/1e6
export function spans(rail){
  const x=rail.pos[0],half=rail.size[0]/2
  return {forward:[2.25,round(x-half)],source:[round(x-half),round(x+half)],aft:[round(x+half),12.8]}
}
export function footBinding(seat,code,end,rail){
  const suffix=code.at(-1)
  const id='Fuselage_paxRail'+lanes[suffix]
  const host='mainDeck_row'+code.slice(0,-1)+lanes[suffix]?.[0]
  if(seat.id!==host||rail?.kind!=='Rails'||rail.id!==id||!['front','aft'].includes(end)||
    parseFloat(seat.props.Yaw)!==0)throw Error('Invalid seat interface '+code+' '+end)
  const x=round(seat.pos[0]+(end==='front'?leg.foot[0]:-leg.foot[0]))
  const y=round(seat.pos[1]+('AC'.includes(suffix)?-.25:.25))
  const z=round(rail.pos[2]+rail.size[2])
  const matches=Object.entries(spans(rail)).filter(([, [a,b]])=>x>=a&&x<b)
  if(matches.length!==1||Math.abs(y-rail.pos[1])>1e-6||Math.abs(z-seat.pos[2]-.01)>1e-6)
    throw Error('Off-track foot '+code+' '+end)
  return {interface:'RA52/'+code+'/'+end,host,seat:code,end,rail:id,point:[x,y,z],
    span:matches[0][0],role:'RA-52 demo attachment',unit:'m',frame:'deck XYZ'}
}
export function railFor(code){
  return 'Fuselage_paxRail'+lanes[code.at(-1)]
}
