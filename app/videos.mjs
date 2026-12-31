// Lessons made of short videos (see video-guide.md), as BlackboardLM stores them: a list of
// videos, each with its own steps and problem cards. Older courses stored one long board lesson,
// a list of steps; these helpers read both.

/** A lesson of videos is a list of objects with "steps"; an older board lesson is a list of steps. */
export const isVideoLesson = lesson => Array.isArray(lesson) && lesson.length > 0 && Array.isArray(lesson[0]?.steps)

// Wording the guide rules out, which the site's own check does not look for. After a problem is
// solved the teacher must not tack on a warning ("The trap is ...", "A common mistake is ..."):
// a slip is named at the step of the working where it would happen. Only these set phrases are
// matched, so a lesson about an ion trap or a TRAP instruction is left alone.
const WARNING = /\bthe trap(?: here)? (?:is|would be)\b|\b(?:a|the|one) (?:common|usual|classic) (?:mistake|trap|slip|error)\b/i

/** What to fix in a lesson's wording, one line each, counting videos and steps from 1. Empty when it is fine. */
export function wordingProblems(lesson) {
  if (!isVideoLesson(lesson)) return []
  const problems = []
  lesson.forEach((video, v) => {
    ;(video.steps ?? []).forEach((step, s) => {
      const found = [step?.say, step?.speak].map(text => (typeof text === 'string' ? text.match(WARNING) : null)).find(Boolean)
      if (found) problems.push(`Video ${v + 1}, step ${s + 1} says "${found[0]}". Never add a warning after a problem is solved, and never say "the trap is" or "a common mistake is". If the slip matters, say it at the step of the working where it would happen, as part of doing that step; otherwise cut this step, and anything in its "do" with it.`)
    })
  })
  return problems
}

/** The video and step a step number names, when the steps of all the videos are counted in a row. */
function unflat(videos, flat) {
  let left = flat
  for (let index = 0; index < videos.length; index += 1) {
    if (left < videos[index].steps.length) return { video: index, step: left }
    left -= videos[index].steps.length
  }
  return null
}

/** The card on the board at a step of a video: the last one put up at or before it. */
function cardAt(video, step) {
  let id = null
  for (let at = 0; at <= step && at < video.steps.length; at += 1) {
    for (const move of video.steps[at].do ?? []) {
      if (move?.op === 'card') id = move.card
      if (move?.op === 'clear') id = null
    }
  }
  return (video.cards ?? []).find(card => card.id === id) ?? null
}

/** A problem posed on the board: what the teacher said when handing it over, at the last stop at or before a step. */
function taskAt(video, step) {
  for (let at = Math.min(step, video.steps.length - 1); at >= 0; at -= 1) if (video.steps[at].yours) return video.steps[at].say ?? null
  return null
}

/**
 * What the learner did in a lesson, written out for the AI writing the next one. In a lesson of
 * videos, the answers are their own verdict after each "your turn": got it, or not quite.
 */
export function answersFor(chapter, answers) {
  const mine = (answers ?? []).filter(answer => answer.chapter === chapter.number)
  if (isVideoLesson(chapter.lesson)) {
    return mine.flatMap(answer => {
      const at = unflat(chapter.lesson, answer.step)
      if (!at) return []
      const video = chapter.lesson[at.video]
      const card = cardAt(video, at.step)
      return [{
        video: video.title,
        chapter: [...video.steps.slice(0, at.step + 1)].reverse().find(step => step.chapter)?.chapter ?? null,
        problem: card ? card.text : taskAt(video, at.step),
        gotIt: answer.correct,
        said: answer.correct ? 'got it' : 'not quite',
        node: answer.node,
        at: answer.at,
      }]
    })
  }
  return mine.map(answer => {
    const step = chapter.lesson[answer.step] ?? {}
    const ask = step.ask ?? {}
    return { step: answer.step + 1, question: step.say, options: ask.options, correctOption: ask.options?.[ask.answer], picked: answer.picked < 0 ? '(skipped)' : ask.options?.[answer.picked], correct: answer.correct, node: answer.node, link: answer.link, reasoning: answer.reasoning, at: answer.at }
  })
}

/** What they asked the tutor while watching, for the AI writing the next lesson. */
export function chatFor(chapter, chat) {
  const steps = isVideoLesson(chapter.lesson) ? chapter.lesson.flatMap(video => video.steps) : chapter.lesson
  return (chat ?? []).filter(message => message.chapter === chapter.number).map(message => ({ who: message.role === 'user' ? 'learner' : 'tutor', atStep: message.step + 1, whileWatching: steps[message.step]?.say, text: message.text }))
}

/** The names of the figures a lesson shows: on the board, or on a card. */
export function figuresIn(lesson) {
  const steps = isVideoLesson(lesson) ? lesson.flatMap(video => video.steps ?? []) : lesson ?? []
  const onBoard = steps.flatMap(step => (step?.do ?? []).flatMap(move => (move?.op === 'draw' && move.item?.kind === 'image' ? [move.item.src] : [])))
  const onCards = isVideoLesson(lesson) ? lesson.flatMap(video => (video.cards ?? []).flatMap(card => (card?.picture?.figure ? [card.picture.figure] : []))) : []
  return [...new Set([...onBoard, ...onCards])]
}
