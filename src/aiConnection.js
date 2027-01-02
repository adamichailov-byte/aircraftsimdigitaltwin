import {contentId,examples} from './aiContext.mjs'

async function post(body) {
  const response = await fetch('/api/ai',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
  })
  const result = await response.json()
  if (!response.ok) throw Error(result.error)
  return result
}

export function installConnection(model) {
  if (!document.querySelector('meta[name="atlas-ai"]')) return
  const modelId = contentId(model)
  return ({feed,view,resize,openRecord,isPreview})=>{
    const launch = document.createElement('form')
    launch.id = 'askAtlas'
    launch.innerHTML = `
      <input type="text" placeholder="Ask Cabin Atlas" aria-label="Ask Cabin Atlas" maxlength="320" autocomplete="off">
      <button aria-controls="aiConnection" aria-expanded="false" aria-label="Open Ask Cabin Atlas"><span>Ask</span>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 5h16v12H10l-6 4zM8 9h8m-8 4h5"/></svg>
      </button>`
    document.querySelector('.headerMeta').before(launch)
    const bar = launch.querySelector('input')
    const toggle = launch.querySelector('button')
    const panel = document.createElement('aside')
    panel.id = 'aiConnection'
    panel.hidden = true
    panel.setAttribute('aria-label','Ask Cabin Atlas')
    panel.innerHTML = `
      <div class="askHead"><strong>Ask Cabin Atlas</strong>
        <button id="fresh" title="New conversation">New chat</button>
        <button class="dismiss" aria-label="Close conversation">×</button>
      </div>
      <div class="thread" tabindex="0" aria-label="Conversation">
        <div class="welcome">
          <small></small>
          <h2>Where would you like to start?</h2>
          <div class="prompts"></div>
          <p>Try a suggestion locally. No cloud calls.</p>
        </div>
        <div role="log" aria-label="Messages" aria-live="polite"></div>
      </div>
      <form id="ask">
        <button type="button" class="subject" hidden></button>
        <textarea rows="2" maxlength="320" aria-label="Your question" placeholder="Ask about the aircraft…" required></textarea>
        <div class="askTools">
          <select aria-label="Sample questions"><option value="">Examples</option></select>
          <button id="guided" type="button">Run locally</button>
          <button type="submit">Send</button>
        </div>
        <small role="status"></small>
      </form>`
    document.body.append(panel)
    const find = selector=>panel.querySelector(selector)
    const thread = find('.thread'), log = find('[role=log]'), welcome = find('.welcome')
    const question = find('textarea'), samples = find('select'), status = find('[role=status]')
    const fresh = find('#fresh'), chip = find('.subject'), send = find('[type=submit]'), guided = find('#guided')
    const sheet = matchMedia('(max-width: 900px), (max-height: 520px)')
    let session, selection, busy=false, offline=true, remaining=0, provider, revision, gap
    function add(parent,tag,text,style) {
      const node = document.createElement(tag)
      node.textContent = text
      if (style) node.className = style
      parent.append(node)
      return node
    }
    function sample() {
      return examples.find(item=>item.question===question.value.trim())
    }
    function controls() {
      const local = !!sample()
      fresh.disabled = busy
      send.hidden = offline
      send.disabled = busy || !remaining || !question.value.trim()
      guided.hidden = !offline&&!local
      guided.disabled = busy||!local
      for (const button of panel.querySelectorAll('.prompts button,.reply')) button.disabled=busy
      chip.hidden = !selection
      chip.textContent = selection ? 'Selected · '+selection.id+'  ×' : ''
      chip.title = 'Remove selected record from question'
      if (!session) return
      status.textContent = busy?'Checking records…':offline?'Offline · Choose an example or suggestion.':
        provider+' · '+remaining+' calls left. Send shares your question, view and context. Use sample data only.'
    }
    function select(id,type) {
      if (isPreview()) return
      selection = id ? {id,type:type||'occurrence'} : undefined
      controls()
    }
    chip.onclick = ()=>{ select(); question.focus() }
    function refresh() {
      const report = feed.report
      if (revision===report&&gap===feed.gap) return
      revision = report
      gap = feed.gap
      log.querySelectorAll('.reply').forEach(b=>b.remove())
      find('.welcome small').textContent = feed.gap?'Report gap · Design only':report.aircraft+' · Report '+report.revision
      const prompts = find('.prompts')
      prompts.replaceChildren()
      const suggestions = feed.gap?['seat_count','inspect_part','trace_service']:
        ['blocked_areas',report.revision===1?'receive_material':'task_counts','trace_service']
      for (const tool of suggestions) {
        const example = examples.find(item=>item.tool===tool)
        add(prompts,'button',example.question).onclick = ()=>ask(example.question,true)
      }
      if (log.childElementCount) {
        add(log,'small',feed.gap?'Report gap · Design only':'Now using '+report.aircraft+' · Report '+report.revision)
        thread.scrollTop = thread.scrollHeight
      }
      controls()
    }
    function close() {
      if (panel.hidden) return
      const focused = panel.contains(document.activeElement)
      panel.hidden = true
      toggle.setAttribute('aria-expanded','false')
      if (focused) toggle.focus({preventScroll:true})
      resize()
    }
    async function start() {
      const draft = question.value
      busy = true
      controls()
      status.textContent = 'Connecting…'
      try {
        const data = await post({newSession:true,session})
        session = data.session
        offline = data.provider==='offline'
        provider = data.provider==='cloudflare'?'Cloudflare':'Groq'
        status.title = data.model
        remaining = data.remaining
        log.replaceChildren()
        welcome.hidden = false
        if (question.value===draft) question.value = ''
        samples.value = ''
        thread.scrollTop = 0
      } catch (error) {
        session = undefined
        status.textContent = error.message+' · Choose New chat to reconnect.'
      } finally {
        busy = false
        controls()
      }
    }
    async function open() {
      if (document.querySelector('#explorer.open')) document.querySelector('#closeParts').click()
      panel.hidden = false
      refresh()
      toggle.setAttribute('aria-expanded','true')
      resize()
      question.focus({preventScroll:true})
      if (!session&&!busy) await start()
      if (log.lastElementChild) thread.scrollTop = thread.scrollHeight
    }
    launch.onsubmit = async e=>{
      e.preventDefault()
      const text = bar.value.trim()
      if (!text&&!panel.hidden) return close()
      await open()
      if (text) {
        question.value = text
        bar.value = ''
        controls()
        // Review the provider disclosure before a cloud request.
        if (sample()) ask(text,true)
      }
    }
    fresh.onclick = ()=>{ select(); start(); question.focus() }
    find('.dismiss').onclick = close
    for (const {question:text} of examples) samples.add(new Option(text,text))
    samples.onchange = ()=>{
      if (samples.value) question.value = samples.value
      samples.value = ''
      question.focus()
      controls()
    }
    question.oninput = controls
    question.onkeydown = e=>{
      if (e.key==='Enter'&&!e.shiftKey&&!e.isComposing) {
        e.preventDefault()
        if (offline&&sample()) guided.click()
        else if (!offline&&!send.disabled) send.click()
      }
    }
    function display(turn,result,report) {
      const reply = add(turn,'div',result.answer,'answer')
      add(turn,'small',result.scope+' · '+(result.guided?'Local':provider))
      if (result.truncated) add(turn,'small','Showing a subset of records.')
      if (result.evidence.length) {
        const details = add(turn,'details','')
        add(details,'summary','Supporting records')
        const list = add(details,'ul','')
        for (const entry of result.evidence) add(list,'li',entry)
      }
      if (result.subject) {
        add(turn,'button','Open record','record').onclick = ()=>{
          openRecord(result.subject)
          if (sheet.matches) close()
        }
      }
      if (report===feed.report&&!feed.gap) {
        for (const text of result.replies) {
          const action = add(turn,'button',text,'reply')
          action.title = 'Follow up locally'
          action.onclick = ()=>ask(text,true,true)
        }
      }
      if (!panel.hidden) thread.scrollTop += (turn.offsetHeight<=thread.clientHeight-24 ? turn : reply).getBoundingClientRect().top-thread.getBoundingClientRect().top-12
    }
    async function ask(text,local,reply=false) {
      if (busy||!session||!text) return
      refresh()
      busy = true
      welcome.hidden = true
      log.querySelectorAll('.reply').forEach(b=>b.remove())
      const turn = add(log,'div','','turn')
      add(turn,'p',text,'asked')
      const report = feed.report
      const {aircraft,configuration,revision} = report
      const context = local?undefined:selection
      if (context) add(turn,'small','Selected · '+context.id)
      question.value = ''
      controls()
      thread.scrollTop = thread.scrollHeight
      try {
        const body = {session,view:view(),scope:'cabin',selection:context,aircraft,configuration,revision,
          question:text,guided:local,reply}
        body.reportId = feed.gap?null:await contentId(feed.history.map(item=>item.report))
        body.modelId = await modelId
        const result = await post(body)
        remaining = result.remaining
        display(turn,result,report)
      } catch (error) {
        add(turn,'p',error.message,'askError')
        if (!question.value) question.value = text
        thread.scrollTop = thread.scrollHeight
      } finally {
        busy = false
        controls()
      }
    }
    guided.onclick = ()=>ask(question.value.trim(),true)
    find('#ask').onsubmit = e=>{ e.preventDefault(); if (!send.disabled&&!offline) ask(question.value.trim(),false) }
    return {close,select,refresh,
      width:()=>panel.hidden||sheet.matches?0:panel.getBoundingClientRect().right,
      handles(e) {
        if (e.key==='Escape'&&!panel.hidden&&!document.querySelector('#viewbar.open,dialog[open]')) {
          close()
          return true
        }
        return panel.contains(e.target)||launch.contains(e.target)
      }
    }
  }
}
