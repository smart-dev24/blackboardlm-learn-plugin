#!/usr/bin/env node
// Runs the instant the learner enters /blackboardlm-learn:start, before the model sees anything.
//
// Without this, a file attached to the command is loaded into the chat and the model reads it
// before it gets round to opening the window. That is slow and it is the wrong place for the
// file: the window is where the work happens. So this takes the topic and the file paths out of
// what was typed, opens the window with them (bin/start.mjs), and tells Claude Code not to send
// the message to the model at all.
//
// It runs for two events (hooks/hooks.json). UserPromptExpansion: the message is the command, typed
// first, and Claude Code is about to expand it. UserPromptSubmit: any message at all. That second
// one is for a message where the command is not first, most often a file dropped in before it:
//   @"/Users/me/book.pdf"
//   /blackboardlm-learn:start
// Claude Code does not treat that as a command, so nothing expands and the model gets the raw
// text and the file. Left alone it goes looking for another way to "make a course". Here the
// command is found wherever it is in the message and the window is opened all the same.
//
// It steps aside, leaving the message to go on the normal way, whenever it cannot finish the job
// by itself: Claude is not signed in on this computer, or the window could not be started.
import { execFileSync } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

const START = fileURLToPath(new URL('./start.mjs', import.meta.url))
const stepAside = () => process.exit(0)

let event
try {
  event = JSON.parse(readFileSync(0, 'utf8'))
} catch {
  stepAside()
}
if (process.env.BLACKBOARDLM_HOOK_LOG) appendFileSync(process.env.BLACKBOARDLM_HOOK_LOG, `${JSON.stringify(event)}\n`)

// What was typed besides the command. The event for a slash command carries it apart from the
// name. Otherwise the command is looked for in the whole message, standing as a word of its own,
// and everything around it (before and after) is what was typed.
const COMMAND = /(^|\s)\/blackboardlm-learn:start(?=\s|$)/
const isSubmit = event.hook_event_name === 'UserPromptSubmit'
const name = String(event.command_name ?? '')
const line = String(event.prompt ?? '')
// The Claude app sometimes puts notes of its own in front of what the learner typed, wrapped in
// <system-reminder> tags (a chat started with no folder gets a long one). They are meant for the
// model, not the learner, so they are cut out before anything is put in the window's box.
const NOTES = /<system-reminder>[\s\S]*?<\/system-reminder>/g
let typed
if (/(^|:)start$/.test(name) && (name.includes('blackboardlm-learn') || event.command_source === 'plugin')) typed = String(event.command_args ?? '').replace(NOTES, ' ')
// A message that begins with the command is a real slash command: the expansion event opens the
// window for it, so the submit event leaves it alone and the window is never opened twice.
else if (isSubmit && /^\s*\/blackboardlm-learn:start(\s|$)/.test(line)) stepAside()
else if (COMMAND.test(line)) typed = line.replace(NOTES, ' ').replace(COMMAND, ' ')
else stepAside()

// Files are named with an @, in quotes, or as a plain path. Only things that really are files on
// this computer count; everything else stays part of the topic.
const files = []
const asFile = text => {
  const path = text.replace(/^~(?=\/)/, homedir())
  try {
    if (path.startsWith('/') && existsSync(path) && statSync(path).isFile()) {
      files.push(path)
      return true
    }
  } catch {
    // Not a file.
  }
  return false
}
const topic = typed
  .replace(/@"([^"]+)"|@'([^']+)'|"((?:\/|~\/)[^"]+)"|'((?:\/|~\/)[^']+)'|@?((?:\/|~\/)(?:\\ |[^\s])+)/g, (whole, a, b, c, d, e) => (asFile((a ?? b ?? c ?? d ?? e).replace(/\\ /g, ' ')) ? ' ' : whole))
  .replace(/\s+/g, ' ')
  .trim()

let out
try {
  out = execFileSync(process.execPath, [START, ...(process.env.BLACKBOARDLM_HOOK_NO_OPEN ? ['--no-open'] : []), ...files.flatMap(file => ['--file', file]), ...(topic ? [topic] : [])], { encoding: 'utf8', timeout: 25_000, stdio: ['ignore', 'pipe', 'pipe'] })
} catch {
  // Not signed in (the command handles that with the learner) or it failed: run the normal way.
  stepAside()
}

const waiting = [files.length ? `${files.length === 1 ? 'your file' : `your ${files.length} files`} attached` : '', topic ? `"${topic}" in the box` : ''].filter(Boolean).join(' and ')
const restarted = out.includes('older copy was still running, so it was restarted') ? ' (An older copy was running, so it was restarted first.)' : ''
const reason = `BlackboardLM is open in its own window${waiting ? `, with ${waiting}` : ''}. Press Enter there to start. Everything happens in that window, so you can close this chat.${restarted}`
// Either way the message stops here and the learner is shown `reason` in its place.
console.log(JSON.stringify(isSubmit
  ? { decision: 'block', reason }
  : { decision: 'block', reason, hookSpecificOutput: { hookEventName: event.hook_event_name ?? 'UserPromptExpansion', suppressOriginalPrompt: true } }))
