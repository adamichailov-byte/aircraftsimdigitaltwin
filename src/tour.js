const $=q=>document.querySelector(q)
const key='cabin-atlas.quick-tour.v2'
const steps=[
  ['Explore Cabin Atlas','Drag to turn the aircraft. Scroll or pinch to zoom. The menu at the top left switches between Systems, Engineering and Manufacturing.'],
  ['See what connects','These colors show five systems together. In Systems, choose a network to turn it on or off. Choose Cabin to clear the lines.'],
  ['Follow a screen connection','Screen 7A needs power and a picture. In Diagram, choose Power or Data to follow either path to the screen.'],
  ['Explore the ontology','These are the connections for row 7L. Choose a linked part to follow it, or choose All records to search the aircraft.'],
  ['Read the aircraft status','Manufacturing shows a sample build. Orange means work is on hold. Choose a highlighted part to see the reason.'],
  ['Understand a hold','This cable needs a connector kit. Open Why this order? to see what comes first. Aircraft overview takes you back to the other parts.']
]
export function quickTour(preview){
  const card=$('#tour'),trigger=$('#tourButton'),next=$('#nextTour'),prev=$('#prevTour')
  let index=0
  function show(i){
    index=i
    card.dataset.step=String(i)
    card.style.setProperty('--tour-progress',((i+1)/steps.length*100)+'%')
    card.hidden=false
    trigger.setAttribute('aria-expanded','true')
    card.querySelector('small').textContent='Quick tour · '+(i+1)+' of '+steps.length
    card.querySelector('h2').textContent=steps[i][0]
    const text=i===5&&!document.querySelector('#info .taskState')?.textContent.includes('On hold')
      ?'This is the row 7 lighting cable. Read its latest report and open Why this order? to see what comes first.'
      :steps[i][1]
    card.querySelector('p').textContent=text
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
  trigger.onclick=()=>{if(card.hidden){go(0);next.focus()}else dismiss(true)}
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
