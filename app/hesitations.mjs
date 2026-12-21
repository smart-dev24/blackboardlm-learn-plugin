// Hesitations: every place the learner wavered.
//
// The knowledge map says what is known, partly known and missed. That is three colours, and a
// lot falls between them. A learner who picks the right option while saying "I think it's this,
// maybe" comes out green on the map, yet they told us they are not sure. Those are the places a
// course loses someone: it moves on because the map says known.
//
// So this reads every answer the learner gave, word for word, and lists each idea on which they
// showed any doubt at all. Nothing here is a judgement by Claude and nothing is summarised: an
// answer is on the list if it was wrong, if they said they did not know, if the confidence
// confidence was below "Certain", or if their own words carried doubt ("I think", "maybe", "not
// sure", "no wait"). The course is then held to it: every entry has to be settled in a lesson
// and written down in course/settled.json, or the lesson is not saved (see `unsettled` below
// and "Hesitations" in lesson-guide.md).
//
// Answers come from two places:
//  - probe-log.jsonl: the probe, one row per question.
//  - course/answers-chapter-<n>.json: what they answered while playing lesson n on BlackboardLM.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Words of doubt, as people say them out loud. Most answers are dictated, so the text is rough
// speech-to-text: these are matched anywhere in it, in any case. Plain fillers ("like", "so",
// "I mean") are left out: they are how people talk, not doubt.
const DOUBT = [
  [/\bi\s+(?:really\s+|actually\s+|honestly\s+)?(?:don'?t|do\s+not)\s+(?:really\s+|even\s+)?know\b/i, "I don't know"],
  [/\b(?:idk|no\s+idea|not\s+a\s+clue)\b/i, "I don't know"],
  [/\b(?:i'?m\s+|i\s+am\s+)?not\s+(?:\w+\s+){0,2}sure\b/i, 'not sure'],
  [/\b(?:don'?t|do\s+not|can'?t|cannot)\s+(?:really\s+|exactly\s+)?(?:remember|recall)\b/i, "don't remember"],
  [/\bi\s+(?:forgot|forget)\b/i, 'I forgot'],
  [/\b(?:don'?t|do\s+not)\s+(?:really\s+|fully\s+)?(?:understand|get\s+(?:it|this|that))\b/i, "don't understand"],
  [/\bconfus\w*/i, 'confused'],
  [/\bwhat\s+(?:is|are|does)\s+(?:this|that|his|the|it)\b/i, 'asked what something is'],
  [/\b(?:this|that|it)(?:'s|\s+is)\s+(?:really\s+|so\s+|very\s+)?(?:hard|tricky|a\s+trick)\b/i, 'said it is hard'],
  [/\bi\s+(?:just\s+)?guess\b|\bguessing\b|\bjust\s+a\s+guess\b/i, 'I guess'],
  [/\bi\s+think\b/i, 'I think'],
  [/\bi\s+believe\b/i, 'I believe'],
  [/\bi\s+feel\s+like\b/i, 'I feel like'],
  [/\bi(?:'?m|\s+am)\s+assuming\b|\bi\s+assume\b/i, "I'm assuming"],
  [/\bpretty\s+sure\b/i, 'pretty sure'],
  [/\bmaybe\b|\bperhaps\b|\bmight\s+be\b|\bcould\s+be\b/i, 'maybe'],
  [/\bprobably\b/i, 'probably'],
  [/\b(?:kind|sort)\s+of\b|\bkinda\b|\bsorta\b/i, 'kind of'],
  [/\bsomething\s+like\b|\broughly\b/i, 'roughly'],
  [/\b(?:actually\s+)?no\s+wait\b|\bactually\s+no\b|\bwait\s+no\b|\boh\s+wait\b/i, 'changed their mind part way'],
  [/\b50\s*\/\s*50\b|\bfifty\s+fifty\b/i, '50/50'],
]

/** The words of doubt in something the learner said, each once, in the order above. */
export function doubtWords(text) {
  const found = []
  for (const [pattern, name] of DOUBT) if (pattern.test(String(text ?? '')) && !found.includes(name)) found.push(name)
  return found
}

const ORDER = { missed: 0, unsure: 1, hedged: 2 }
const LEVEL_OF_SIGN = { wrong: 'missed', 'did not know': 'missed', skipped: 'missed', 'wrong while certain': 'missed' }

// One answer, in the same shape whichever file it came from, with the signs of doubt it shows.
function oneTime({ question, picked, right, wasRight, confidence, said }) {
  const signs = []
  const pick = String(picked ?? '').trim()
  const didNotKnow = /^i\s+don'?t\s+know$/i.test(pick)
  const skipped = pick === '' || pick === '(skipped)'
  if (didNotKnow) signs.push('did not know')
  else if (skipped) signs.push('skipped')
  else if (!wasRight) signs.push('wrong')
  // The four choices (see SURE in page.html): Guessing, Unsure, Fairly sure, Certain.
  const sure = String(confidence ?? '')
  if (!wasRight && !didNotKnow && !skipped && /^certain/i.test(sure)) signs.push('wrong while certain')
  if (wasRight && sure !== '' && !/^certain/i.test(sure)) signs.push(`right, but rated it "${sure}"`)
  for (const word of doubtWords(said)) signs.push(`said "${word}"`)
  return { question: String(question ?? ''), picked: pick, right: String(right ?? ''), wasRight: Boolean(wasRight), confidence: sure, said: String(said ?? '').trim(), signs }
}

const levelOf = times => {
  let level = null
  for (const time of times) {
    for (const sign of time.signs) {
      const one = LEVEL_OF_SIGN[sign] ?? (sign.startsWith('right, but rated') ? 'unsure' : 'hedged')
      if (level === null || ORDER[one] < ORDER[level]) level = one
    }
  }
  return level
}

// Every idea with at least one sign of doubt among its answers from one place (`from`). All the
// answers on that idea are kept, the clean ones too: together they show where the doubt starts.
function entriesFrom(from, prefix, answers, names) {
  const byIdea = new Map()
  for (const answer of answers) {
    if (!answer.idea) continue
    byIdea.set(answer.idea, [...(byIdea.get(answer.idea) ?? []), oneTime(answer)])
  }
  const entries = []
  for (const [idea, times] of byIdea) {
    const level = levelOf(times)
    if (level !== null) entries.push({ id: `${prefix}:${idea}`, idea, name: names.get(idea) ?? idea, from, level, times })
  }
  return entries
}

const readJson = file => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

/**
 * Every hesitation in a session folder: the probe's, and those of each lesson in `lessons`
 * (chapter numbers whose answers are in course/answers-chapter-<n>.json).
 * Most serious first: missed, then unsure, then hedged.
 */
export function hesitationsOf(folder, lessons = []) {
  const graph = ['knowledge-graph.json', 'territory.json'].map(name => readJson(join(folder, name))).find(Boolean)
  const names = new Map((graph?.nodes ?? []).map(node => [node.id, node.name ?? node.id]))
  const entries = []
  const log = join(folder, 'probe-log.jsonl')
  if (existsSync(log)) {
    const rows = readFileSync(log, 'utf8').split('\n').filter(line => line.trim()).flatMap(line => {
      try {
        return [JSON.parse(line)]
      } catch {
        return []
      }
    })
    entries.push(...entriesFrom('probe', 'probe', rows.map(row => ({ idea: row.target, question: row.question, picked: row.pick, right: row.answer, wasRight: row.result === 'correct', confidence: row.confidence, said: row.reasoning })), names))
  }
  for (const n of lessons) {
    const answers = readJson(join(folder, 'course', `answers-chapter-${n}.json`))
    if (!Array.isArray(answers)) continue
    entries.push(...entriesFrom(`lesson ${n}`, `lesson-${n}`, answers.map(answer => ({ idea: answer.node, question: answer.question, picked: answer.picked, right: answer.correctOption, wasRight: answer.correct === true, confidence: '', said: answer.reasoning })), names))
  }
  return entries.sort((a, b) => ORDER[a.level] - ORDER[b.level])
}

const WHAT = 'Every idea on which the learner showed any doubt, worked out from their own answers and words, nothing left out. level: "missed" (wrong, or said they did not know), "unsure" (right, but rated below certain), "hedged" (right, with words of doubt). "times" is every answer they gave on that idea, with what they said. Every entry must be settled in a lesson and recorded in course/settled.json under its "id". See "Hesitations" in the lesson guide.'

/**
 * Writes hesitations.json in a session folder, for whoever writes the lesson.
 * What is already in the file is kept, so an entry never disappears once the course has been
 * planned around it. The probe's entries are added the first time; `lesson` adds the entries of
 * the lesson the learner has just finished.
 */
export function writeHesitations(folder, lesson = null) {
  try {
    const file = join(folder, 'hesitations.json')
    const kept = readJson(file)?.hesitations
    const before = Array.isArray(kept) ? kept : []
    const have = new Set(before.map(entry => entry.id))
    const fresh = hesitationsOf(folder, lesson === null ? [] : [lesson]).filter(entry => !have.has(entry.id))
    const hesitations = [...before, ...fresh].sort((a, b) => (ORDER[a.level] ?? 3) - (ORDER[b.level] ?? 3))
    writeFileSync(file, JSON.stringify({ what: WHAT, hesitations }, null, 2))
    return hesitations
  } catch {
    // Answers that cannot be read give no list; the lesson is written as before.
    return []
  }
}

/**
 * What is still owed before chapter `n` can be saved: one line per problem, for Claude to fix.
 * course/settled.json is Claude's record of where each hesitation is dealt with:
 *   { "probe:geometric-return": { "chapter": 2, "step": 14, "question": 16 }, ... }
 * Every entry of hesitations.json has to be there with a chapter. Those given to a chapter
 * already written (this one included) need the step where the board settles it, and the missed
 * and unsure ones a question after it that makes the learner use it.
 */
export function unsettled(folder, n, lesson, chapterCount) {
  const hesitations = readJson(join(folder, 'hesitations.json'))?.hesitations
  if (!Array.isArray(hesitations) || hesitations.length === 0) return []
  const file = join(folder, 'course', 'settled.json')
  if (!existsSync(file)) return [`course/settled.json was not written. hesitations.json lists ${hesitations.length} places the learner wavered; give every one a chapter, following "Hesitations" in the guide.`]
  const settled = readJson(file)
  if (settled === null || typeof settled !== 'object' || Array.isArray(settled)) return ['course/settled.json is not valid. It must be one object: { "<id from hesitations.json>": { "chapter": 2, "step": 14, "question": 16 } }.']
  const steps = Array.isArray(lesson) ? lesson : []
  const problems = []
  for (const entry of hesitations) {
    const label = `"${entry.id}" (${entry.name}, ${entry.level})`
    const record = settled[entry.id]
    if (record === undefined || record === null) {
      problems.push(`course/settled.json has nothing for ${label}. Every entry of hesitations.json needs a chapter.`)
      continue
    }
    const lessonNumber = Number(/^lesson (\d+)$/.exec(entry.from ?? '')?.[1] ?? 0)
    if (!Number.isInteger(record.chapter) || record.chapter < 1 || record.chapter > chapterCount) {
      problems.push(`course/settled.json: ${label} needs "chapter", a number from 1 to ${chapterCount}.`)
      continue
    }
    if (record.chapter <= lessonNumber) {
      problems.push(`course/settled.json: ${label} came up while they played lesson ${lessonNumber}, so it has to be settled in a later chapter, not chapter ${record.chapter}.`)
      continue
    }
    if (record.chapter > n) continue
    const isThisChapter = record.chapter === n
    const inRange = step => Number.isInteger(step) && step >= 1 && (!isThisChapter || step <= steps.length)
    if (!inRange(record.step)) {
      problems.push(`course/settled.json: ${label} is given to chapter ${record.chapter}${isThisChapter ? ', the one you just wrote' : ', which is already written'}, so it needs "step": the step of that chapter where the board settles it${isThisChapter ? ` (1 to ${steps.length})` : ''}. If it was not settled there, give it to a later chapter.`)
      continue
    }
    if (entry.level === 'hedged') continue
    if (!inRange(record.question) || record.question < record.step) {
      problems.push(`course/settled.json: ${label} needs "question": the step, at or after step ${record.step}, whose question makes the learner use exactly this.`)
    } else if (isThisChapter && !steps[record.question - 1]?.ask) {
      problems.push(`course/settled.json: ${label} names step ${record.question} as its question, but that step asks nothing. Add a question there that cannot be answered without this idea, or point to the step that has one.`)
    }
  }
  return problems
}
