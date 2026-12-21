// How a connection on the learner's map changes with each judgement Claude makes of it.
// A connection has a strength from 0 to 1: how firmly the learner holds it. It is not set in
// one go. Every answer that uses the connection well adds a step, and three steps make it as
// strong as it is on the content map. An answer that shows the two ideas are not joined takes a
// step away. Holding it by a wrong rule drops it to nothing and keeps the rule, in the
// learner's words, until a later answer uses the connection well.

/** One judgement moves a connection's strength by this much. */
export const STRENGTH_STEP = 1 / 3

const round = value => Math.round(value * 100) / 100

/**
 * Applies one judgement to an edge of knowledge-graph.json and returns the edge, changed in
 * place. state is "held", "missing" or "wrong"; claim is the wrong rule, for "wrong".
 */
export function judgeLink(edge, state, claim = '') {
  // The history has no ceiling: every judgement is counted, with when it happened. BlackboardLM
  // draws the connection from these counts; the 0 to 1 strength below is this window's own view.
  if (state === 'held') edge.uses = (edge.uses ?? 0) + 1
  if (state === 'missing' || state === 'wrong') edge.misses = (edge.misses ?? 0) + 1
  edge.lastUsedAt = new Date().toISOString().slice(0, 10)
  // Counted in whole steps, so three good answers reach exactly 1.
  const steps = Math.round((typeof edge.strength === 'number' ? edge.strength : 0) / STRENGTH_STEP)
  const top = Math.round(1 / STRENGTH_STEP)
  if (state === 'held') {
    edge.strength = round(Math.min(top, steps + 1) * STRENGTH_STEP)
    edge.held = 'held'
    delete edge.claim
  } else if (state === 'missing') {
    edge.strength = round(Math.max(0, steps - 1) * STRENGTH_STEP)
    edge.held = edge.strength > 0 ? 'held' : 'missing'
    delete edge.claim
  } else if (state === 'wrong') {
    edge.strength = 0
    edge.held = 'wrong'
    const text = String(claim ?? '').trim().slice(0, 240)
    if (text) edge.claim = text
    else delete edge.claim
  }
  return edge
}
