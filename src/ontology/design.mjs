import {createIndex,canonical} from './index.mjs'
import {cabin} from './cabin.mjs'
import {services} from './services.mjs'
import {routes,fixtures,segmentMembership} from './routes.mjs'
import {work} from './work.mjs'
import {systemGraph} from '../systemGraph.mjs'
import {identities} from '../identity.mjs'
import {workPlan} from '../work.mjs'
import {revisedModel} from '../configuration.mjs'

const cache=new WeakMap()
export function designFor(model,configuration='RA-52-A',graph,plan){
  if(!['RA-52-A','RA-52-B'].includes(configuration))throw Error('Unknown configuration '+configuration)
  if(plan&&plan.configuration!==configuration)throw Error('Wrong work configuration')
  if(graph&&graph.nodes['IFE-7A'].role!==(configuration==='RA-52-B'?revisedModel(model).display.role:model.systems.devices['IFE-7A'].role))
    throw Error('Wrong graph configuration')
  if(!cache.has(model))cache.set(model,new Map())
  const designs=cache.get(model)
  if(designs.has(configuration))return designs.get(configuration)
  const input=configuration==='RA-52-B'?revisedModel(model).updated:model
  const network=graph||systemGraph(input)
  const operations=plan||workPlan(input,identities(input,network),configuration)
  const db=createIndex(configuration)
  cabin(db,input)
  services(db,input,network)
  routes(db,input,network)
  fixtures(db,input)
  work(db,input,operations)
  const index=db.finish()
  let segments
  const design=Object.freeze({...index,fingerprint:JSON.stringify(canonical(input)),
    segments:()=>segments??=segmentMembership(network)})
  designs.set(configuration,design)
  return design
}
