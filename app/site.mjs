// Which BlackboardLM site courses are sent to, and how the plugin says whose they are.
//
// The plugin is not a browser, so it cannot sign in with a cookie. Instead it keeps a key: a
// long random secret made on this computer. The learner approves the key once, on the site's
// Connect page, while signed in there. From then on every request to the site carries the key,
// and the site knows whose courses they are.
//
// Both files live in ~/.blackboardlm (BLACKBOARDLM_HOME moves it, for tests):
//   config.json    {"site": "http://localhost:3000"}   optional: send to another site
//   account.json   the key for each site, readable by this user only

import { createHash, randomBytes } from 'node:crypto'
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const HOME = process.env.BLACKBOARDLM_HOME ?? join(homedir(), '.blackboardlm')
const ACCOUNT = join(HOME, 'account.json')

function readJson(file) {
  try {
    const value = JSON.parse(readFileSync(file, 'utf8'))
    return value && typeof value === 'object' ? value : {}
  } catch {
    return {}
  }
}

const clean = url => String(url).trim().replace(/\/+$/, '')

// BLACKBOARDLM_URL wins, then config.json, then the real site.
const configured = readJson(join(HOME, 'config.json')).site
export const SITE = clean(process.env.BLACKBOARDLM_URL ?? (typeof configured === 'string' && configured ? configured : 'https://blackboardlm.com'))

const KEY = /^blm_[A-Za-z0-9_-]{43}$/

/** This computer's key for a site, or null when it has none yet. */
export function siteKey(site = SITE) {
  const key = readJson(ACCOUNT).sites?.[clean(site)]?.key
  return typeof key === 'string' && KEY.test(key) ? key : null
}

/** This computer's key for a site, made now if there is none. Making a key does not connect it. */
export function ensureSiteKey(site = SITE) {
  const have = siteKey(site)
  if (have) return have
  const key = `blm_${randomBytes(32).toString('base64url')}`
  const account = readJson(ACCOUNT)
  account.sites = { ...account.sites, [clean(site)]: { key, madeAt: new Date().toISOString() } }
  mkdirSync(HOME, { recursive: true })
  writeFileSync(ACCOUNT, JSON.stringify(account, null, 2), { mode: 0o600 })
  // The mode above only applies to a new file.
  try { chmodSync(ACCOUNT, 0o600) } catch { /* not a file system with modes */ }
  return key
}

/** Headers for a request to a site, with this computer's key when it has one. */
export function withKey(site = SITE, headers = {}) {
  const key = siteKey(site)
  return key ? { ...headers, authorization: `Bearer ${key}` } : headers
}

/** The short code the window and the site's Connect page both show, so the learner can match them. */
export const checkCode = key => createHash('sha256').update(`blackboardlm-connect:${key}`).digest('hex').slice(0, 4).toUpperCase()

/** The page that connects this computer. The key rides after the "#", which browsers never send to a server. */
export const connectUrl = (site = SITE) => `${clean(site)}/courses/connect#key=${ensureSiteKey(site)}`

/**
 * Does the site know whose courses this computer sends?
 *   'yes'      it does
 *   'no'       it asked for a sign-in: the learner has to connect
 *   'unknown'  the site did not answer, or is a version without Connect; nothing to ask of the learner
 */
export async function connection(site = SITE) {
  try {
    const response = await fetch(`${clean(site)}/api/courses/connect`, { headers: withKey(site), signal: AbortSignal.timeout(10_000) })
    if (response.status === 401) return 'no'
    return response.ok ? 'yes' : 'unknown'
  } catch {
    return 'unknown'
  }
}
