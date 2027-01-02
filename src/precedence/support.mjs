import {footBinding,railFor} from '../seatRails.mjs'

// Validate the complete set before emitting any order. Each foot is a separate
// witness for its rail, even though front and aft share an installation task.
export function seatSupport(ctx,seat){
  const {links,entity,assertion}=ctx
  const {single,action,gap,propose}=ctx.scope(seat)
  const mount=action(seat.key,'mount')
  if(!mount)return
  const reject=reason=>gap(reason,mount.id)
  const frame=single(links(seat.key,'hasPart').filter(n=>n.id===seat.id+'.frame'),'seat frame',mount.id)
  if(!frame)return
  const feet=links(frame.target,'hasFeature').filter(n=>entity(n.target).title==='foot')
  if(feet.length!==4)return reject('Expected four seat feet')
  const witnesses=[],slots=new Set(),rails=new Set()
  for(const foot of feet){
    const slot=entity(foot.target).properties.slot
    const [code,end]=slot.split('-')
    const match=single(links(foot.target,'mountedOn'),'unique attachment for '+slot,mount.id)
    if(!match||match.id!==railFor(code)||slots.has(slot))return reject('Incomplete or conflicting foot map at '+slot)
    const rail=entity(match.target)
    const expected=footBinding(seat.properties,code,end,rail.properties)
    const actual=assertion(match).qualifiers
    if(Object.keys(expected).some(k=>JSON.stringify(actual[k])!==JSON.stringify(expected[k])))
      return reject('Invalid interface at '+slot)
    const section=single(links(foot.target,'seatedIn'),'rail section at '+slot,mount.id)
    const profile=expected.span==='source'?'structural profile/body':'demo rail extension/'+expected.span
    const owner=section&&single(links(section.target,'featureOf'),'rail section owner',mount.id)
    if(!owner||owner.target!==match.target||section.id!==match.id+'/'+profile||
      assertion(section).qualifiers.interface!==expected.interface)return reject('Incorrect rail section at '+slot)
    const install=action(match.target,'install')
    if(!install)return reject('Missing rail installation for '+slot)
    slots.add(slot)
    rails.add(match.id)
    witnesses.push({install,foot,match,section,owner})
  }
  if(rails.size!==2)return reject('Expected two rail lines')
  for(const {install,foot,match,section,owner} of witnesses){
    propose('R1',install,mount,'This rail supports both the front and aft feet of seat '+
      assertion(match).qualifiers.seat+'.',[frame,foot,match,section,owner])
  }
}
