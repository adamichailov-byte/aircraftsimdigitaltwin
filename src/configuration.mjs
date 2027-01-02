import {workPlan} from './work.mjs'
import {createFeed} from './feed.mjs'
import {identities} from './identity.mjs'
import {systemGraph} from './systemGraph.mjs'

export const alternative={aircraft:'RA-52-002',configuration:'RA-52-B'}
export function revisedModel(model){
  const updated=structuredClone(model)
  const display=updated.systems.devices['IFE-7A']
  display.title='Screen 7A · Revision B'
  display.role='Revised display option with a shielded data interface.'
  const links=updated.systems.links.filter(e=>e.medium==='data'&&
    (e.target==='SEB-7L'||e.target==='IFE-7A'))
  for(const edge of links)edge.interface='Shielded data harness'
  return {updated,display,links}
}
export function compareBuilds(model,basePlan,report){
  const {updated,display,links}=revisedModel(model)
  const index=identities(updated,systemGraph(updated))
  const plan=workPlan(updated,index,alternative.configuration)
  const feed=createFeed(plan,Date.now,alternative)
  feed.apply(report)
  const scope=plan.scope.get('IFE-7A')
  const added=[...scope].filter(key=>!basePlan.applicable.has(key))
  const constraints=[...scope].flatMap(id=>plan.prerequisites.get(id))
  return {plan,feed,display,links,added,constraints}
}
