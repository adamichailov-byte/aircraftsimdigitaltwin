import {designFor} from '../ontology/design.mjs'
import {explainOrder} from './graph.mjs'

function add(parent,tag,text=''){
  const el=document.createElement(tag)
  el.textContent=text
  parent.append(el)
  return el
}
export function showOrder(parent,model,plan,feed,chosen){
  const panel=add(parent,'details')
  panel.className='orderWhy'
  panel.dataset.section='order-'+chosen.id
  add(panel,'summary','Why this order?')
  panel.addEventListener('toggle',()=>{
    if(!panel.open||panel.children.length>1)return
    const design=designFor(model,plan.configuration,undefined,plan)
    const report=explainOrder(design,chosen.id)
    const records=feed.records
    const title=id=>plan.tasks.get(id)?.title||id
    const stale=feed.receipt&&[chosen.id,...chosen.gates.map(g=>g.id)].some(id=>records.has(id)&&feed.stale(records.get(id)))
    if(feed.gap||stale)add(panel,'p',feed.gap?'Missing updates · Last known status only':'Stale observations · Last known status only')
    if(report.differences.length||report.cycles.union.length)add(panel,'p','Proposed order differs from the saved plan. Review required.')
    if(!report.parents.length)add(panel,'p','No earlier task identified in this model.')
    for(const gap of report.gaps)add(panel,'p',gap.reason)
    for(const edge of report.parents){
      const block=add(panel,'div')
      block.className='orderParent'
      const status=records.get(edge.before)?.status
      add(block,'strong',title(edge.before))
      add(block,'small',status==='accepted'?'Complete':status?'Pending':'No update')
      add(block,'p',edge.proofs[0].reason)
    }
    for(const gate of chosen.gates){
      if(plan.tasks.has(gate.id))continue
      const material=gate.id===chosen.material
      const label=material?records.get(gate.id)?.label||'Material':'Reinspection'
      add(panel,'p',label+' · '+(gate.met==null?'No update':gate.met?(material?'Received':'Passed'):'Waiting'))
    }
    if(report.ancestors.length){
      const prior=add(panel,'details')
      add(prior,'summary',report.ancestors.length+' upstream task'+(report.ancestors.length===1?'':'s'))
      for(const [id,path] of report.ancestors)add(prior,'p',[id,...path.map(e=>e.after)].map(title).join(' → '))
    }
    if(!report.parents.length)return
    const proof=add(panel,'details')
    add(proof,'summary','Evidence and assumptions')
    add(proof,'p',plan.configuration+' · Demo rules for this model')
    for(const edge of report.parents){
      const sources=new Set()
      for(const rule of edge.proofs){
        for(const id of rule.assertions){
          const a=design.assertion(id)
          for(const e of a.evidence)sources.add(design.entity(a.subject).id+' · '+a.term+' · '+
            design.entity(a.object).id+' — '+e.artifact+' '+e.locator)
        }
      }
      const rule=edge.proofs[0]
      const facts=add(proof,'details')
      add(facts,'summary',rule.rule+' · '+title(edge.before))
      add(facts,'strong',edge.before+' · Rule version '+rule.version)
      for(const source of sources)add(facts,'small',source)
    }
  })
}
