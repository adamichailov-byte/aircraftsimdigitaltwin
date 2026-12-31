const $=q=>document.querySelector(q)
const key='cabin-atlas.quick-tour.v1'
const steps=[
  ['Explore the cabin','Drag to rotate and scroll to zoom. Use the top-left view menu to switch workspaces.'],
  ['Systems','All systems shows five networks together. Open Systems to turn individual networks on or off.'],
  ['Diagram','Follow the lines to Screen 7A. Choose Power or Data to see one path at a time.'],
  ['Engineering','Plan shows the cabin from above. Choose Walk to look down the aisle, or Parts to find a seat.'],
  ['Aircraft status','Colors show sample progress. Choose Delay or Rework, then select a part to see what needs attention.'],
  ['Lighting practice','Task planning lets you try installing a light. Cabin progress tracks your practice separately.']
]
export function quickTour(preview){
  const card=$('#tour'),trigger=$('#tourButton'),next=$('#nextTour'),prev=$('#prevTour')
  let index=0
  function show(i){
    index=i
    card.hidden=false
    trigger.setAttribute('aria-expanded','true')
    card.querySelector('small').textContent='Quick tour · '+(i+1)+' of '+steps.length
    card.querySelector('h2').textContent=steps[i][0]
    card.querySelector('p').textContent=steps[i][1]
    prev.hidden=!i
    next.textContent=!i?'Start tour':i===steps.length-1?'Finish':'Next'
    if(i||document.activeElement===prev)next.focus({preventScroll:true})
  }
  function dismiss(focus=false){
    card.hidden=true
    trigger.setAttribute('aria-expanded','false')
    try{localStorage.setItem(key,'seen')}catch{}
    if(focus)trigger.focus()
  }
  function go(i){
    preview(i)
    show(i)
  }
  trigger.onclick=()=>{if(card.hidden){show(0);next.focus()}else dismiss(true)}
  $('#skipTour').onclick=()=>dismiss(true)
  prev.onclick=()=>go(index-1)
  next.onclick=()=>{
    if(index===steps.length-1){preview(0);dismiss(true)}
    else go(index+1)
  }
  document.addEventListener('keydown',e=>{
    if(!card.hidden&&e.key==='Escape'){e.stopPropagation();dismiss(true)}
  },true)
  const leave=e=>{if(!card.hidden&&!e.target.closest('#tour,#tourButton'))dismiss()}
  document.addEventListener('pointerdown',leave,true)
  document.addEventListener('click',leave,true)
  try{if(localStorage.getItem(key))return}catch{}
  show(0)
}
