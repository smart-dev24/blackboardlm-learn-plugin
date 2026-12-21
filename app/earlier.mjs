// Earlier sessions: what this learner has already studied on this computer.
//
// Every session folder in ~/BlackboardLM-courses keeps its map (knowledge-graph.json), with each
// idea coloured by the probe, and the profile written from it (understanding.md). A course pulled
// by /next keeps the answers from its lessons too (course/answers-chapter-N.json). A new session
// can start from that instead of from nothing: the window lists the earlier sessions for Claude,
// Claude asks the learner whether to build on one that fits, and on a yes the session's
// knowledge base is copied into the new folder (earlier/) for Claude to read.

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const TESTED = new Set(['known', 'partial', 'unknown'])
const MIN_TESTED = 3
const MAX_LISTED = 15

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

function newest(folder) {
  let time = statSync(folder).mtimeMs
  for (const name of readdirSync(folder)) {
    try {
      time = Math.max(time, statSync(join(folder, name)).mtimeMs)
    } catch {
      // A file removed mid-scan is skipped.
    }
  }

  return time
}

// The course a session was sent to, and the folder /next pulled it into, when there is one.
function pulledFolder(courses, folder) {
  const sent = readJson(join(folder, 'course', 'sent.json'))
  const id = typeof sent?.id === 'string' ? sent.id.slice(0, 8) : ''
  const pulled = id ? join(courses, `course-${id}`) : ''

  return pulled && existsSync(join(pulled, 'knowledge-graph.json')) ? pulled : null
}

function lessonAnswers(folder) {
  const course = join(folder, 'course')
  if (!existsSync(course)) return []
  return readdirSync(course)
    .map(name => name.match(/^answers-chapter-(\d+)\.json$/))
    .filter(Boolean)
    .sort((a, b) => Number(a[1]) - Number(b[1]))
    .flatMap(match => {
      const answers = readJson(join(course, match[0]))
      return Array.isArray(answers) ? [{ lesson: Number(match[1]), answers }] : []
    })
}

// Uploaded files are stored as <time>-<name>; a file uploaded again from an earlier session gains
// another time in front. The name the learner gave it is what is left.
function uploadNames(folder) {
  const uploads = join(folder, 'uploads')
  if (!existsSync(uploads)) return []
  return readdirSync(uploads).map(name => name.replace(/^(\d{10,}-)+/, ''))
}

function describe(courses, name) {
  const folder = join(courses, name)
  const pulled = name.startsWith('web-') ? pulledFolder(courses, folder) : null
  // A course moved on by /next has the newer map, coloured by the lessons as well as the probe.
  const graph = readJson(join(pulled ?? folder, 'knowledge-graph.json'))
  if (!Array.isArray(graph?.nodes)) return null
  const tested = graph.nodes.filter(node => TESTED.has(node.state)).length
  if (tested < MIN_TESTED) return null
  const lessons = lessonAnswers(pulled ?? folder)
  const saved = readJson(join(folder, 'session.json'))
  const day = name.match(/^web-(\d{4}-\d{2}-\d{2})/)?.[1]

  return {
    id: name,
    folder,
    pulled,
    title: String(saved?.title || graph.title || graph.question || name).slice(0, 90),
    goal: String(graph.question ?? '').slice(0, 160),
    studied: day ?? new Date(saved?.updatedAt ?? newest(folder)).toISOString().slice(0, 10),
    updatedAt: saved?.updatedAt ?? newest(folder),
    ideas: graph.nodes.length,
    tested,
    known: graph.nodes.filter(node => node.state === 'known').length,
    lessons: lessons.length,
    uploads: uploadNames(folder),
    hasProfile: existsSync(join(folder, 'understanding.md')),
  }
}

/**
 * The learner's earlier sessions worth building on, newest first: every session folder whose map
 * was actually probed (at least three ideas tested), apart from the current one. Several sessions
 * on the same title (a chapter probed again, or a test run) count once: the one that was tested
 * most, and the newest of those.
 */
export function earlierSessions(courses, current = null) {
  if (!existsSync(courses)) return []
  const byTitle = new Map()
  for (const name of readdirSync(courses)) {
    if (!/^(web|course)-[\w-]+$/.test(name)) continue
    if (current !== null && join(courses, name) === current) continue
    let session = null
    try {
      session = describe(courses, name)
    } catch {
      continue
    }
    if (session === null) continue
    const key = session.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    const best = byTitle.get(key)
    const better = !best || session.tested + session.lessons * 5 > best.tested + best.lessons * 5 || (session.tested + session.lessons * 5 === best.tested + best.lessons * 5 && session.updatedAt > best.updatedAt)
    if (better) byTitle.set(key, session)
  }

  return [...byTitle.values()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_LISTED)
}

/** The note that tells Claude, at the start of a session, what the learner has studied before. */
export function earlierNote(sessions) {
  if (sessions.length === 0) return ''
  const lines = sessions.map(session => `- ${session.id}: "${session.title}", studied ${session.studied}, ${session.tested} of ${session.ideas} ideas tested${session.lessons ? `, ${session.lessons} lessons answered` : ''}${session.uploads.length ? `, from ${session.uploads.slice(0, 2).join(', ')}` : ''}`)

  return ['(Earlier sessions of this learner on this computer, for the "earlier" question in Scope. Not material to read.)', ...lines].join('\n')
}

function trimmed(text, length) {
  const value = String(text ?? '')
  return value.length > length ? `${value.slice(0, length)}…` : value
}

/**
 * Copies what an earlier session showed into this session's earlier/ folder, where Claude can read
 * it: earlier/<id>.json (the map with every idea's state, level and the learner's own words, the
 * connections they held or missed, and their lesson answers) and earlier/<id>-understanding.md.
 * Returns the files written, relative to the workspace.
 */
export function copyKnowledgeBase(courses, workspace, id) {
  const session = earlierSessions(courses, workspace).find(one => one.id === id)
  if (!session) return []
  const graph = readJson(join(session.pulled ?? session.folder, 'knowledge-graph.json'))
  const out = join(workspace, 'earlier')
  mkdirSync(out, { recursive: true })
  const base = {
    from: session.id,
    title: session.title,
    studied: session.studied,
    goal: session.goal,
    ideas: graph.nodes.map(node => ({
      id: node.id,
      name: node.name,
      what: node.what ?? '',
      importance: node.importance ?? null,
      state: node.state ?? 'untested',
      level: Number.isInteger(node.level) ? node.level : null,
      note: node.note ?? '',
      said: (Array.isArray(node.evidence) ? node.evidence : []).slice(-2).map(words => trimmed(words, 240)),
    })),
    connections: (graph.edges ?? [])
      .filter(edge => edge.held)
      .map(edge => ({ from: edge.from, to: edge.to, why: edge.why ?? '', held: edge.held, claim: edge.claim ?? '' })),
    lessons: lessonAnswers(session.pulled ?? session.folder),
  }
  const written = [`earlier/${id}.json`]
  writeFileSync(join(out, `${id}.json`), JSON.stringify(base, null, 2))
  const profile = [session.pulled, session.folder].filter(Boolean).map(folder => join(folder, 'understanding.md')).find(existsSync)
  if (profile) {
    cpSync(profile, join(out, `${id}-understanding.md`))
    written.push(`earlier/${id}-understanding.md`)
  }

  return written
}
