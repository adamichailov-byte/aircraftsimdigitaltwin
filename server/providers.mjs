import {createInterface} from 'node:readline/promises'
import {Writable} from 'node:stream'
import {stdin,stdout} from 'node:process'

const models = {
  cloudflare: '@cf/google/gemma-4-26b-a4b-it',
  groq: 'openai/gpt-oss-120b'
}

// Keep the token out of shell history, environment variables and disk.
async function readToken() {
  stdout.write('Paste the dedicated API token or key (hidden), then press Enter: ')
  const muted = new Writable({write(chunk,encoding,done){ done() }})
  const input = createInterface({input:stdin,output:muted,terminal:true,historySize:0})
  try {
    return (await input.question('')).trim()
  } finally {
    input.close()
    stdout.write('\n')
  }
}

export async function configure() {
  if (process.argv.includes('--offline')) return {name:'offline', model:'Guided examples'}
  if (!stdin.isTTY) throw Error('Start npm run ai in an interactive terminal.')
  const input = createInterface({input:stdin,output:stdout,historySize:0})
  let name, url
  try {
    const choice = await input.question('Choose 1 Cloudflare Workers Free, 2 Groq Free, or Enter for offline examples: ')
    if (!choice) return {name:'offline', model:'Guided examples'}
    if (!['1','2'].includes(choice)) throw Error('Choose 1 or 2.')
    name = choice === '1' ? 'cloudflare' : 'groq'
    console.log('Model:',models[name])
    console.log('Verify the account is on the free plan with no paid overage, this model is eligible and free quota remains.')
    console.log('Check the account that owns the key. If unsure, press Enter for offline examples.')
    if (await input.question('Type FREE to confirm for this session: ') !== 'FREE')
      return {name:'offline', model:'Guided examples'}
    if (name === 'cloudflare') {
      const id = (await input.question('Cloudflare account ID: ')).trim()
      if (!/^[a-f0-9]{32}$/i.test(id)) throw Error('Expected a 32-character Cloudflare account ID.')
      url = 'https://api.cloudflare.com/client/v4/accounts/'+id+'/ai/v1/chat/completions'
    } else {
      url = 'https://api.groq.com/openai/v1/chat/completions'
    }
  } finally {
    input.close()
  }
  const token = await readToken()
  if (!token || /\s/.test(token)) throw Error('Missing or invalid credential. Restart npm run ai.')
  const model = models[name]
  const expires = Date.now()+60*60*1000
  let stopped
  return {
    name,model,
    async choose(messages,tools) {
      if (stopped) throw Error(stopped)
      if (Date.now() >= expires) throw Error('Free-plan confirmation expired. Restart npm run ai.')
      const limit = name === 'groq' ? {max_completion_tokens:512,reasoning_effort:'low'} : {max_tokens:512}
      let response
      try {
        response = await fetch(url,{
          method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),
          headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
          body:JSON.stringify({model,messages,tools,...limit})
        })
      } catch {
        throw Error('Provider unreachable. Check the network or use offline examples.')
      }
      if (!response.ok) {
        const status = response.status
        if (status === 429) stopped = 'Provider limit reached. Check free quota before restarting.'
        else if ([401,402,403,404].includes(status))
          stopped = 'Check credentials, model eligibility and free plan before restarting.'
        throw Error('Provider HTTP '+status+'. '+(stopped || 'Request failed. No automatic retry.'))
      }
      const payload = await response.json().catch(()=>null)
      const calls = payload?.choices?.[0]?.message?.tool_calls
      if (calls?.length !== 1) throw Error('The model did not select a single supported action. Try a sample question.')
      return calls[0].function
    }
  }
}
