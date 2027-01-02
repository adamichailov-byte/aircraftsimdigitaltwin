// Both ends hash the same parsed JSON. Only the digest crosses the loopback API.
export async function contentId(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  const digest = await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')
}

export const examples = [
  {question:'What needs attention on this aircraft?',tool:'blocked_areas'},
  {question:'How many passenger seats are modeled?',tool:'seat_count'},
  {question:'How many tasks are blocked in this report?',tool:'task_counts'},
  {question:'Which area has the most blocked work?',tool:'blocked_areas'},
  {question:'What is installed at 7A?',tool:'inspect_part',args:{subject:'7A'}},
  {question:'What powers Screen 7A?',tool:'trace_service',args:{subject:'Screen 7A',medium:'power'}},
  {question:'Do Screen 7A and Screen 7B share a data source?',tool:'shared_sources',args:{subject:'Screen 7A',other:'Screen 7B',medium:'data'}},
  {question:'What is holding up join:W-LT-07L?',tool:'explain_task',args:{subject:'join:W-LT-07L'}},
  {question:'What if kit:W-LT-07L arrived?',tool:'receive_material',args:{subject:'kit:W-LT-07L'}},
  {question:'Which records match W-LT-07L?',tool:'resolve_name',args:{subject:'W-LT-07L'}},
  {question:'Show evidence for IFE-7A.',tool:'evidence',args:{subject:'IFE-7A'}}
]
