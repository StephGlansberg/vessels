// Plug your own agent in here. This is the only file you need to change.
// reply() gets what the holder said and the conversation so far, and returns the words to speak.
// Start a sentence with [joy], [anger], [sadness], [surprise], [fear], [disgust], [smirk] or [thinking] to move the face.
export const connected = false // set to true once reply() reaches your agent

export async function reply(text, history, { mask, signal }) {
  return `[joy] You said: ${text}`

  // Example: any agent with an OpenAI-style address on this computer. It must allow this page's origin.
  // Never put a key in a page that other people can open.
  //
  // const r = await fetch('http://127.0.0.1:8642/v1/chat/completions', {
  //   method: 'POST', signal,
  //   headers: { 'content-type': 'application/json', authorization: 'Bearer YOUR_LOCAL_KEY' },
  //   body: JSON.stringify({ model: 'default', messages: [
  //     { role: 'system', content: `You are wearing the ${mask.name} mask. Your words are spoken aloud: keep them short and plain.` },
  //     ...history, { role: 'user', content: text } ] }),
  // })
  // if (!r.ok) throw Error('My agent answered ' + r.status)
  // return (await r.json()).choices[0].message.content
}
