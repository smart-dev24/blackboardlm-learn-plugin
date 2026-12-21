// Keystones: the few ideas of a subject that everything else rests on.
//
// The content map rates every idea (importance: 3 core, 2 supporting, 1 nice to know) and every
// connection (weight: 3 needed, 2 helps, 1 related). On a real map a third or more of the ideas
// are rated core, so the rating alone does not say where a course must slow down. What does is
// how much is built on an idea: follow the "needed" connections out from it, as far as they go,
// and count the ideas reached. Those ideas cannot be understood without it.
//
// An idea is a keystone when it is rated core and at least 3 ideas rest on it, or when at least 5
// rest on it whatever its rating. A lesson gives a keystone more room (see "Keystones" in
// lesson-guide.md), and the map draws a ring around it. Nothing here looks at what the learner
// knows: a keystone is a fact about the subject.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const CORE_NEEDS = 3
const ANY_NEEDS = 5

/** The keystones of a map, the one most rests on first: [{ id, name, rests, restingOnIt: [ids] }]. */
export function keystonesOf(graph) {
  const nodes = Array.isArray(graph?.nodes) ? graph.nodes : []
  const edges = Array.isArray(graph?.edges) ? graph.edges : []
  // A map written before connections were rated has no weights: there every connection counts.
  const isRated = edges.some(edge => [1, 2, 3].includes(edge.weight))
  const builtOn = new Map()
  for (const edge of edges) {
    if (isRated && edge.weight !== 3) continue
    builtOn.set(edge.from, [...(builtOn.get(edge.from) ?? []), edge.to])
  }
  const ids = new Set(nodes.map(node => node.id))
  const restingOn = id => {
    const found = new Set()
    const walk = from => {
      for (const next of builtOn.get(from) ?? []) {
        if (next === id || found.has(next) || !ids.has(next)) continue
        found.add(next)
        walk(next)
      }
    }
    walk(id)
    return [...found]
  }
  const isCore = node => node.importance === 3 || node.tier === 'backbone'
  const all = nodes
    .map(node => ({ node, restingOnIt: restingOn(node.id) }))
    .filter(({ node, restingOnIt }) => restingOnIt.length >= ANY_NEEDS || (isCore(node) && restingOnIt.length >= CORE_NEEDS))
    .sort((a, b) => b.restingOnIt.length - a.restingOnIt.length)
  // A keystone is one of a few: never more than a quarter of the map.
  return all.slice(0, Math.max(3, Math.ceil(nodes.length / 4))).map(({ node, restingOnIt }) => ({ id: node.id, name: node.name ?? node.id, rests: restingOnIt.length, restingOnIt }))
}

/** Works out the keystones of the map in a session folder and writes them to keystones.json there, for whoever writes the lesson. */
export function writeKeystones(folder) {
  try {
    const file = ['knowledge-graph.json', 'territory.json'].map(name => join(folder, name)).find(existsSync)
    if (file === undefined) return []
    const keystones = keystonesOf(JSON.parse(readFileSync(file, 'utf8')))
    writeFileSync(join(folder, 'keystones.json'), JSON.stringify({
      what: 'The ideas of this subject that everything else rests on, worked out from the map. "rests" is how many ideas cannot be understood without this one; "restingOnIt" is their ids. See "Keystones" in the lesson guide.',
      keystones,
    }, null, 2))
    return keystones
  } catch {
    // A map that cannot be read gives no keystones; the lesson is written as before.
    return []
  }
}
