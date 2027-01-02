import {designFor} from './design.mjs'
import {inspect,trace,explain} from './queries.mjs'
import {observations} from './work.mjs'
import {media} from './index.mjs'

function element(parent,tag,text){
  const node=document.createElement(tag)
  node.textContent=text
  parent.append(node)
  return node
}
function fold(parent,label){
  const section=element(parent,'details','')
  element(section,'summary',label)
  return section
}
function label(text){
  return text.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase()
}
function evidenceText(proof){
  return [proof.origin,proof.artifact,proof.locator,proof.rule,proof.reference?.locator].filter(Boolean).join(' · ')
}
export function showRelationships(info,model,graph,id,type,build){
  info.querySelector('.ontology')?.remove()
  if(!id)return
  const panel=fold(info,'Engineering relationships')
  panel.className='ontology'
  panel.dataset.section='ontology:'+id
  panel.addEventListener('toggle',()=>{
    if(!panel.open||panel.children.length>1)return
    const design=designFor(model,build?.plan.configuration||'RA-52-A',graph,build?.plan)
    const report=build?observations(design,build.plan,build.feed):undefined
    const db=report?.index||design
    const result=inspect(design,id,{type,build:report})
    if(!result.subject){
      element(panel,'p','No engineering record for this selection.')
      return
    }
    const history=[]
    const body=element(panel,'div','')
    function render(current){
      body.replaceChildren()
      const subject=current.subject
      if(history.length){
        const back=element(body,'button','‹ Back to '+history.at(-1).subject.title)
        back.onclick=()=>render(history.pop())
      }
      element(body,'h3',subject.title)
      for(const gap of current.gaps)element(body,'p',gap)
      if(current.attachment){
        const {mappings,rails}=current.attachment
        element(body,'p',mappings.length+' seat feet · '+rails.length+' rail lines · RA-52 demo')
        for(const {foot,interfaces} of mappings){
          for(const link of interfaces){
            const q=db.assertion(link.assertion).qualifiers
            element(body,'small',db.entity(foot).properties.slot+' → '+db.entity(link.target).title+
              ' · '+(q.span==='source'?'source span':q.span+' extension')+' · X '+q.point[0]+' m')
          }
        }
      }
      if(subject.properties.kind==='Rails')element(body,'p','RA-52 demo rail line · X 2.25–12.8 m. Original span · X 2.4–4.9 m.')
      if(current.workState){
        const task=current.workState
        element(body,'p',(task.gap?'Last report · Missing updates · ':'')+task.state+(task.stale?' · Stale observation':''))
        for(const gate of task.gates)element(body,'p',(gate.met==null?'Unknown':gate.met?'Met':'Waiting')+' · '+gate.reason)
      }
      const properties=fold(body,'Source and properties')
      element(properties,'small',evidenceText(subject.evidence))
      if(subject.evidence.override)element(properties,'small',evidenceText(subject.evidence.override))
      if(subject.properties.frame)element(properties,'p',subject.properties.frame+' · '+subject.properties.unit)
      for(const field of ['role','description','pos','center','size','placementOrigin','medium','interface','provenance','boundary','slot','count','state','status','massKg','yawDegrees','displayLengthM','polylineLengthM','radius','anchor','local','direction','condition','title','detail','action','promised','finished','due','plannedHours','bookedHours','observed','serial','required','installed']){
        const value=subject.properties[field]
        if(value!=null)element(properties,'p',label(field)+' · '+value)
      }
      if(subject.type==='occurrence'){
        for(const [medium,[,inverse]] of Object.entries(media)){
          if(!current.matches.some(m=>m.label===inverse))continue
          const path=trace(design,subject.key,medium)
          const chains=path.paths.filter(p=>!path.paths.some(other=>other.length>p.length&&other[p.length-1].to===p.at(-1).to))
          for(const chain of chains){
            const names=chain.map(step=>db.entity(step.to).title).reverse()
            element(body,'p',label(medium)+' · '+[...names,subject.title].join(' → '))
          }
        }
      }
      if(subject.type==='connection'){
        const {source,target,medium}=subject.properties
        element(body,'p',medium+' · '+source+' → '+target)
      }
      const byRelation=new Map()
      for(const match of current.matches){
        if(!byRelation.has(match.label))byRelation.set(match.label,[])
        byRelation.get(match.label).push(match)
      }
      for(const [relation,matches] of byRelation){
        const section=fold(body,label(relation)+' · '+matches.length)
        for(const match of matches){
          const target=match.target
          const caption=target.type==='feature'?target.title+' · '+target.properties.slot:target.title+' · '+target.id
          const button=element(section,'button',caption)
          button.onclick=()=>{
            history.push(current)
            render(inspect(design,target.key,{build:report}))
          }
          const proof=fold(section,'Evidence')
          for(const assertion of explain(db,match.assertion.id)){
            for(const item of assertion.evidence)element(proof,'small',evidenceText(item))
          }
          if(match.assertion.qualifiers.why)element(proof,'p',match.assertion.qualifiers.why)
        }
      }
    }
    render(result)
  })
}
