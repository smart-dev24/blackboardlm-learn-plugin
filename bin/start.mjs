#!/usr/bin/env node
// Starts the BlackboardLM server if it is not already running, then opens its window.
// The server is detached, so it keeps running after the Claude Code chat that started it closes,
// and it shuts itself off a few minutes after the last window closes.
//   node start.mjs                 start (or reuse) the server and open the window
//   node start.mjs binary search   the same, with "binary search" waiting in the window's box
//   node start.mjs --file /path/to/notes.pdf chapter 6
//                                  the same, with that file already attached in the window
//                                  (--file can be given more than once)
//   node start.mjs --no-open       start (or reuse) the server only
//   node start.mjs --sign-in       if Claude Code is signed out, sign in first, then start
// Signed out and without --sign-in, it starts nothing and says so (exit code 3).
import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdirSync, openSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SITE } from '../app/site.mjs'

const PORT = Number(process.env.BLACKBOARDLM_PORT ?? 4318)
const ADDRESS = `http://localhost:${PORT}`
const RUN = join(homedir(), 'BlackboardLM-courses', '.learn')
const LOG_FILE = join(RUN, 'server.log')
const SERVER = fileURLToPath(new URL('../app/server.mjs', import.meta.url))
// How long the server waits with no window open before it shuts itself off.
const IDLE_EXIT_MS = Number(process.env.BLACKBOARDLM_IDLE_EXIT_MS ?? 5 * 60_000)
// Files to attach are named with --file; everything else that is not a flag is the topic.
const ARGS = process.argv.slice(2)
const FILES = []
const MISSING = []
const WORDS = []
for (let i = 0; i < ARGS.length; i += 1) {
  if (ARGS[i] === '--file') {
    const path = resolve(String(ARGS[i += 1] ?? '').replace(/^@/, ''))
    if (existsSync(path) && statSync(path).isFile()) FILES.push(path)
    else MISSING.push(path)
  } else if (!ARGS[i].startsWith('--')) {
    WORDS.push(ARGS[i])
  }
}
// Notes the Claude app writes for the model (<system-reminder> blocks) are never the learner's
// words, so they are dropped if one ever arrives here with the topic.
const TOPIC = WORDS.join(' ').replace(/<system-reminder>[\s\S]*?<\/system-reminder>/g, ' ').replace(/\s+/g, ' ').trim()
// Files wait in a note the server reads when the window opens: it copies them into the new
// session, and the window shows them attached. Nothing is read or sent anywhere before that.
const PENDING = join(RUN, 'pending.json')
// The page reads the topic from the address, puts it in the box, then clears the address.
const QUERY = new URLSearchParams({ ...(TOPIC ? { topic: TOPIC } : {}), ...(FILES.length ? { attach: '1' } : {}) }).toString()
const WINDOW_ADDRESS = QUERY ? `${ADDRESS}/?${QUERY}` : ADDRESS
// The same claude the server runs. BLACKBOARDLM_CLAUDE swaps it, for testing the sign-in.
const INSTALLED_CLAUDE = join(homedir(), '.local/bin/claude')
const CLAUDE = process.env.BLACKBOARDLM_CLAUDE ?? (existsSync(INSTALLED_CLAUDE) ? INSTALLED_CLAUDE : 'claude')
const SIGN_IN_WAIT_MS = 5 * 60_000

async function isUp() {
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/`, { signal: AbortSignal.timeout(1500) })
    return res.ok
  } catch {
    return false
  }
}

function lastLogLines() {
  if (!existsSync(LOG_FILE)) return ''
  return readFileSync(LOG_FILE, 'utf8').trim().split('\n').slice(-8).join('\n')
}

// Started from a Claude Code chat, this process carries that chat's own plumbing (session ids,
// and in the desktop app a sign-in that only that chat can renew). The server outlives the chat,
// so it gets the environment a plain terminal would have and uses the Claude Code command-line login.
function serverEnv() {
  const env = { ...process.env, PORT: String(PORT), BLACKBOARDLM_IDLE_EXIT_MS: String(IDLE_EXIT_MS) }
  const hostSignIn = 'CLAUDE_CODE_SDK_HAS_HOST_AUTH_REFRESH' in env
  for (const key of Object.keys(env)) if (key === 'CLAUDECODE' || key.startsWith('CLAUDE_')) delete env[key]
  if (hostSignIn) delete env.ANTHROPIC_BASE_URL

  return env
}

// Claude behind the window uses the Claude Code command-line login. `claude auth status` prints
// JSON either way and exits 1 when signed out.
function signInState() {
  let out
  try {
    out = execFileSync(CLAUDE, ['auth', 'status'], { env: serverEnv(), encoding: 'utf8', timeout: 20_000, stdio: ['ignore', 'pipe', 'pipe'] })
  } catch (error) {
    if (error.code === 'ENOENT') return 'missing'
    out = error.stdout ?? ''
  }
  try {
    const status = JSON.parse(out)
    return status.loggedIn === true || (status.authMethod ?? 'none') !== 'none' ? 'signed-in' : 'signed-out'
  } catch {
    return 'signed-out'
  }
}

// `claude auth login` opens the sign-in page in the browser and finishes by itself once the learner
// approves, through a callback on this computer. stdin stays open so it waits instead of giving up.
function signIn() {
  return new Promise(resolve => {
    const login = spawn(CLAUDE, ['auth', 'login'], { env: serverEnv(), stdio: ['pipe', 'pipe', 'pipe'] })
    const timer = setTimeout(() => {
      login.kill()
      finish('timed-out')
    }, SIGN_IN_WAIT_MS)
    // Signed in some other way meanwhile, such as an older sign-in page: that counts too.
    const check = setInterval(() => {
      if (signInState() !== 'signed-in') return
      login.kill()
      finish('done')
    }, 3000)
    const finish = result => {
      clearTimeout(timer)
      clearInterval(check)
      resolve(result)
    }
    login.on('error', () => finish('failed'))
    login.on('exit', code => finish(code === 0 ? 'done' : 'failed'))
  })
}

async function startServer() {
  mkdirSync(RUN, { recursive: true })
  const log = openSync(LOG_FILE, 'a')
  const child = spawn(process.execPath, [SERVER], {
    detached: true,
    stdio: ['ignore', log, log],
    cwd: RUN,
    env: serverEnv(),
  })
  child.unref()
  for (let i = 0; i < 40; i++) {
    if (await isUp()) return true
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  return false
}

// Chrome or Edge open the page as its own window, with no tabs or address bar.
function openWindow() {
  if (process.platform === 'darwin') {
    for (const app of ['Google Chrome', 'Microsoft Edge', 'Brave Browser']) {
      const installed = [`/Applications/${app}.app`, join(homedir(), `Applications/${app}.app`)].some(existsSync)
      if (!installed) continue
      execFileSync('open', ['-na', app, '--args', `--app=${WINDOW_ADDRESS}`, '--window-size=1400,900'], { stdio: 'ignore' })
      return `its own ${app} window`
    }
    execFileSync('open', [WINDOW_ADDRESS], { stdio: 'ignore' })
    return 'your browser'
  }
  if (process.platform === 'win32') {
    execFileSync('cmd', ['/c', 'start', '', 'msedge', `--app=${WINDOW_ADDRESS}`], { stdio: 'ignore' })
    return 'its own Edge window'
  }
  execFileSync('xdg-open', [WINDOW_ADDRESS], { stdio: 'ignore' })
  return 'your browser'
}

function waitText(ms) {
  const [count, unit] = ms < 60_000 ? [Math.round(ms / 1000), 'second'] : [Math.round(ms / 60_000), 'minute']
  return `${count} ${unit}${count === 1 ? '' : 's'}`
}

const signInBefore = signInState()
if (signInBefore === 'missing') {
  console.log('The Claude Code command-line tool (claude) was not found on this computer, and Claude needs it to run behind the window. Install it from https://code.claude.com, sign in, then run /blackboardlm-learn:start again.')
  process.exit(1)
}
if (signInBefore === 'signed-out') {
  if (!process.argv.includes('--sign-in')) {
    console.log('NOT SIGNED IN. Claude Code is not signed in on this computer, so Claude cannot run behind the window yet. Nothing was started. Run this command again with --sign-in: it opens the Claude sign-in page in the browser and waits up to 5 minutes for the learner to approve it, then opens the window.')
    process.exit(3)
  }
  const result = await signIn()
  if (result !== 'done' || signInState() !== 'signed-in') {
    console.log(result === 'timed-out'
      ? 'Sign-in was not approved within 5 minutes, so nothing was started. Run /blackboardlm-learn:start again to get a fresh sign-in page.'
      : 'Sign-in did not finish, so nothing was started. Run /blackboardlm-learn:start again to try again.')
    process.exit(1)
  }
}

// A server left running from before the plugin was updated still has the old program in memory,
// so the window would open onto features that are not there. If the one that is up is not this
// build, it is replaced: asked to save and quit, or stopped if it is too old to be asked.
// The same goes for one started before the site was changed in ~/.blackboardlm/config.json: it
// read the site once, when it started, and would keep sending courses to the old one.
const STAMP = [SERVER, fileURLToPath(new URL('./figures.mjs', import.meta.url))].map(file => Math.round(statSync(file).mtimeMs)).join('-')
async function replaceIfOutdated() {
  let running = null
  try {
    const res = await fetch(`http://127.0.0.1:${PORT}/version`, { signal: AbortSignal.timeout(1500) })
    running = res.ok ? await res.json() : { stamp: null, busy: false, legacy: true }
  } catch {
    return 'current'
  }
  if (running.stamp === STAMP && (running.site ?? SITE) === SITE) return 'current'
  if (running.busy) return 'busy'
  if (!running.legacy) {
    await fetch(`http://127.0.0.1:${PORT}/quit`, { method: 'POST', headers: { origin: ADDRESS, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(3000) }).catch(() => {})
  } else {
    // Too old to be asked. It is stopped only if it really is this program; it saves its session as it goes.
    try {
      for (const pid of execFileSync('lsof', ['-ti', `tcp:${PORT}`, '-sTCP:LISTEN'], { encoding: 'utf8' }).split(/\s+/).filter(Boolean)) {
        const command = execFileSync('ps', ['-o', 'command=', '-p', pid], { encoding: 'utf8' })
        if (/blackboardlm/i.test(command) && command.includes('server.mjs')) process.kill(Number(pid), 'SIGTERM')
      }
    } catch {
      return 'stuck'
    }
  }
  for (let i = 0; i < 24; i++) {
    if (!(await isUp())) return 'replaced'
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  return 'stuck'
}

const outdated = (await isUp()) ? await replaceIfOutdated() : 'current'
const wasUp = await isUp()
if (!wasUp && !(await startServer())) {
  console.log(`The BlackboardLM server did not start. Last lines of ${LOG_FILE}:\n${lastLogLines()}`)
  process.exit(1)
}
mkdirSync(RUN, { recursive: true })
if (FILES.length) writeFileSync(PENDING, JSON.stringify({ files: FILES, at: Date.now() }))
else rmSync(PENDING, { force: true })
const where = process.argv.includes('--no-open') ? null : openWindow()
console.log([
  ...(signInBefore === 'signed-out' ? ['Signed in to Claude. This computer stays signed in, so this should not be needed again for a long time.'] : []),
  wasUp ? `BlackboardLM was already running at ${ADDRESS}.` : `BlackboardLM started at ${ADDRESS}.`,
  ...(outdated === 'replaced' ? ['An older copy was still running, so it was restarted with the current version. Your sessions are saved and listed under Recent.'] : []),
  ...(outdated === 'busy' ? ['An older copy is still running and Claude is mid-answer in it, so it was left alone. New features, such as attached files, will work after it finishes: run this command again then.'] : []),
  ...(outdated === 'stuck' ? ['An older copy is still running and could not be restarted. Close every BlackboardLM window, wait five minutes, and run this command again.'] : []),
  where ? `Opened it in ${where}.` : 'Window not opened (--no-open).',
  ...(FILES.length && where ? [`${FILES.length === 1 ? 'Your file is' : `Your ${FILES.length} files are`} attached in the window, ready to send.`] : []),
  ...(MISSING.length ? [`Could not find: ${MISSING.join(', ')}. Add ${MISSING.length === 1 ? 'it' : 'them'} in the window with the + button.`] : []),
  ...(TOPIC && where ? [`"${TOPIC}" is waiting in the box on the home screen. Press Enter there to start.`] : []),
  ...(!TOPIC && FILES.length && where ? ['Press Enter in the window to start.'] : []),
  `It keeps running after this chat closes, and shuts itself off ${waitText(IDLE_EXIT_MS)} after you close the window.`,
].join('\n'))
