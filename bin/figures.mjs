#!/usr/bin/env node
// Cuts figures out of the learner's uploaded material, so a lesson can show the real map or
// chart from their textbook and draw on top of it.
//
// It does two things, and only these:
//   page  turns one page of an uploaded PDF into a picture to look at
//   crop  cuts a box out of that page and saves it as a figure of the course
//
// Boxes are given as left, top, right, bottom, each from 0 to 1000 across and down the page.
// Everything it reads is inside the session's own uploads folder, and everything it writes is
// inside that session's course/figures folder. It can be run by hand:
//
//   node figures.mjs list
//   node figures.mjs page <file> <page>
//   node figures.mjs crop <file> <page> <left> <top> <right> <bottom> <id> [what it shows]
//
// with --folder <session folder> when not run from inside one.
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync, copyFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { basename, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { figuresIn } from '../app/videos.mjs'
import { withKey } from '../app/site.mjs'

// BLACKBOARDLM_COURSES points a test copy at its own folder, as in app/server.mjs.
const COURSES = process.env.BLACKBOARDLM_COURSES ?? join(homedir(), 'BlackboardLM-courses')
const FIGURE_ID = /^[a-z0-9][a-z0-9-]{0,39}$/
const PICTURES = new Set(['.png', '.jpg', '.jpeg'])

class Problem extends Error {}

/** The session folder being worked in. It must be one of the learner's BlackboardLM folders. */
export function workFolder(folder) {
  const path = resolve(folder ?? process.cwd())
  if (!existsSync(path)) throw new Problem(`There is no folder ${path}.`)
  const real = realpathSync(path)
  if (!real.startsWith(realpathSync(COURSES) + sep)) throw new Problem('Figures can only be made inside a BlackboardLM session folder.')
  return real
}

// Where uploads may be read from: this session's own, and, for a course continued from
// another folder, the uploads of the session it was made in (recorded by the pull step).
function uploadFolders(folder) {
  const list = [join(folder, 'uploads')]
  try {
    const linked = JSON.parse(readFileSync(join(folder, 'course', 'next.json'), 'utf8')).uploads
    if (typeof linked === 'string' && existsSync(linked)) {
      const real = realpathSync(linked)
      if (real.startsWith(realpathSync(COURSES) + sep) && basename(real) === 'uploads') list.push(real)
    }
  } catch {
    // Not a continued course.
  }
  return list.filter(existsSync)
}

/** The uploaded files a figure can be cut from. */
export function listUploads(folder) {
  return uploadFolders(folder).flatMap(dir => readdirSync(dir).filter(name => ['.pdf', ...PICTURES].includes(extname(name).toLowerCase())).map(name => ({ name, path: join(dir, name) })))
}

function findUpload(folder, wanted) {
  const name = basename(String(wanted ?? ''))
  const files = listUploads(folder)
  // Uploads are stored with a time in front of the name, so the bare name is accepted too.
  const match = files.find(file => file.name === name) ?? files.filter(file => file.name.endsWith(`-${name}`))[0]
  if (!match) throw new Problem(`There is no uploaded file "${name}". The uploads are: ${files.map(file => file.name).join(', ') || 'none'}.`)
  return realpathSync(match.path)
}

/** A picture file's size in pixels, read from its first bytes. PNG and JPEG. */
export function pictureSize(bytes) {
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50) return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
  if (bytes.length > 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) { at += 1; continue }
      const marker = bytes[at + 1]
      // The frame header, in any of its forms, carries the height and then the width.
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) }
      at += 2 + bytes.readUInt16BE(at + 2)
    }
  }
  throw new Problem('That file is not a PNG or JPEG picture.')
}

// The program that turns PDF pages into pictures: poppler's pdftoppm, or Python with PyMuPDF.
let found
function renderer() {
  if (found) return found
  for (const tool of ['pdftoppm', '/opt/homebrew/bin/pdftoppm', '/usr/local/bin/pdftoppm', '/usr/bin/pdftoppm']) {
    try {
      execFileSync(tool, ['-v'], { stdio: 'ignore' })
      return (found = { kind: 'poppler', tool })
    } catch {
      // Try the next place.
    }
  }
  try {
    execFileSync('python3', ['-c', 'import fitz'], { stdio: 'ignore' })
    return (found = { kind: 'pymupdf', tool: 'python3' })
  } catch {
    throw new Problem('Cutting figures out of a PDF needs poppler, which is not installed on this computer. Install it with: brew install poppler')
  }
}

const PYTHON = `
import sys, fitz
pdf, page, out, dpi = sys.argv[1], int(sys.argv[2]), sys.argv[3], float(sys.argv[4])
doc = fitz.open(pdf)
if page < 1 or page > len(doc): sys.exit(3)
p = doc[page - 1]
clip = None
if len(sys.argv) > 5:
    l, t, r, b = [float(v) for v in sys.argv[5:9]]
    clip = fitz.Rect(p.rect.width * l / 1000, p.rect.height * t / 1000, p.rect.width * r / 1000, p.rect.height * b / 1000)
p.get_pixmap(matrix=fitz.Matrix(dpi / 72, dpi / 72), clip=clip).save(out, jpg_quality=88)
print(p.rect.width, p.rect.height)
`

// Draws a page of a PDF, or a box of it, to a JPEG at a resolution. Returns the page's size in points.
function draw(pdf, page, out, dpi, box) {
  const { kind, tool } = renderer()
  try {
    if (kind === 'pymupdf') {
      const [width, height] = execFileSync(tool, ['-c', PYTHON, pdf, String(page), out, String(dpi), ...(box ?? []).map(String)], { encoding: 'utf8' }).trim().split(/\s+/).map(Number)
      return { width, height }
    }
    const prefix = out.replace(/\.jpg$/, '')
    const first = ['-f', String(page), '-l', String(page), '-singlefile', '-jpeg', '-jpegopt', 'quality=88']
    if (!box) {
      execFileSync(tool, ['-r', String(dpi), ...first, pdf, prefix], { stdio: ['ignore', 'ignore', 'pipe'] })
      const size = pictureSize(readFileSync(out))
      return { width: (size.width * 72) / dpi, height: (size.height * 72) / dpi }
    }
    const scale = dpi / 72
    const [l, t, r, b] = box.values
    const { width, height } = box.page
    const px = value => String(Math.round(value))
    execFileSync(tool, ['-r', String(dpi), ...first, '-x', px((width * l * scale) / 1000), '-y', px((height * t * scale) / 1000), '-W', px((width * (r - l) * scale) / 1000), '-H', px((height * (b - t) * scale) / 1000), pdf, prefix], { stdio: ['ignore', 'ignore', 'pipe'] })
    return { width, height }
  } catch (error) {
    if (error instanceof Problem) throw error
    throw new Problem(`Could not read page ${page} of that file. Does it have that many pages?`)
  }
}

const wholeNumber = (value, name, low, high) => {
  const number = Number(value)
  if (!Number.isInteger(number) || number < low || number > high) throw new Problem(`${name} must be a whole number from ${low} to ${high}.`)
  return number
}

/** Turns one page of an uploaded PDF into a picture, 1000 pixels wide, for looking at. */
export function renderPage(folder, file, pageNumber) {
  const pdf = findUpload(folder, file)
  if (extname(pdf).toLowerCase() !== '.pdf') throw new Problem('Only a PDF has pages. An uploaded picture can be used whole: crop it with the box 0 0 1000 1000.')
  const page = wholeNumber(pageNumber, 'The page', 1, 5000)
  const dir = join(folder, 'course', 'figures', 'pages')
  mkdirSync(dir, { recursive: true })
  const out = join(dir, `${basename(pdf, extname(pdf)).replace(/[^\w-]/g, '_').slice(-40)}-p${page}.jpg`)
  // A first small drawing gives the page's size, so the real one can be made exactly 1000 wide.
  const size = draw(pdf, page, out, 36)
  draw(pdf, page, out, (1000 / size.width) * 72)
  return { path: out, ...pictureSize(readFileSync(out)) }
}

/** The course's figures so far, as listed in course/figures.json. */
export function readFigures(folder) {
  try {
    const list = JSON.parse(readFileSync(join(folder, 'course', 'figures.json'), 'utf8'))
    return Array.isArray(list) ? list.filter(entry => FIGURE_ID.test(entry?.id ?? '') && existsSync(join(folder, 'course', 'figures', String(entry.name)))) : []
  } catch {
    return []
  }
}

/**
 * Runs a short script that works out the numbers of an example, so no answer in a lesson is
 * guessed. It runs in a separate Node with the permission model on: it cannot read or write any
 * file or start any program, and it is stopped after 10 seconds. What it prints is returned.
 */
export function calculate(code) {
  const source = String(code ?? '')
  if (!source.trim()) throw new Problem('Give the script as one argument, in single quotes.')
  if (source.length > 20000) throw new Problem('That script is too long. Keep it under 20,000 characters.')
  // Node 20 and 21 call the switch --experimental-permission; later versions call it --permission.
  for (const flag of ['--permission', '--experimental-permission']) {
    const run = spawnSync(process.execPath, [flag, '--no-warnings', '-e', source], { cwd: tmpdir(), env: {}, encoding: 'utf8', timeout: 10_000, maxBuffer: 200_000 })
    if (/bad option/.test(run.stderr ?? '')) continue
    if (run.error?.code === 'ETIMEDOUT' || run.signal) throw new Problem('The script ran for more than 10 seconds and was stopped.')
    const out = (run.stdout ?? '').slice(0, 20000)
    if (run.status !== 0) throw new Problem(`The script failed: ${(run.stderr ?? '').trim().split('\n').slice(0, 6).join(' ')}`)
    return out
  }
  throw new Problem('Working numbers out needs Node.js 20 or newer.')
}

/** What earlier chapters took from the material (course/used.json), so a later one picks new pieces. */
export function readUsed(folder) {
  try {
    const list = JSON.parse(readFileSync(join(folder, 'course', 'used.json'), 'utf8'))
    return Array.isArray(list) ? list.filter(entry => typeof entry?.piece === 'string' && entry.piece.trim()).map(entry => ({ chapter: Number(entry.chapter) || '?', piece: entry.piece.trim().slice(0, 160), as: String(entry.as ?? '').slice(0, 20) })) : []
  } catch {
    return []
  }
}

/** Cuts a box out of a page (or takes a whole uploaded picture) and saves it as a figure. */
export function cropFigure(folder, file, pageNumber, values, id, what = '') {
  if (!FIGURE_ID.test(String(id))) throw new Problem('A figure id is lowercase letters, digits and hyphens, such as map-east.')
  const [l, t, r, b] = values.map(Number)
  if (![l, t, r, b].every(value => Number.isFinite(value) && value >= 0 && value <= 1000) || r - l < 30 || b - t < 30) {
    throw new Problem('The box is left top right bottom, each from 0 to 1000 across and down the page, and at least 30 wide and tall.')
  }
  const source = findUpload(folder, file)
  const dir = join(folder, 'course', 'figures')
  mkdirSync(dir, { recursive: true })
  let name = `${id}.jpg`
  let page = 1
  if (extname(source).toLowerCase() === '.pdf') {
    page = wholeNumber(pageNumber, 'The page', 1, 5000)
    const out = join(dir, name)
    const size = draw(source, page, out, 36)
    // Sharp enough to zoom into: about 1500 pixels on its longer side, within sensible limits.
    const longest = Math.max((size.width * (r - l)) / 1000, (size.height * (b - t)) / 1000)
    const dpi = Math.max(110, Math.min(320, (1500 / longest) * 72))
    draw(source, page, out, dpi, { values: [l, t, r, b], page: size })
  } else {
    if (l !== 0 || t !== 0 || r !== 1000 || b !== 1000) throw new Problem('An uploaded picture can only be used whole: give the box 0 0 1000 1000.')
    name = `${id}${extname(source).toLowerCase() === '.png' ? '.png' : '.jpg'}`
    copyFileSync(source, join(dir, name))
  }
  const size = pictureSize(readFileSync(join(dir, name)))
  const entry = { id, name, ...size, what: String(what).trim().slice(0, 200), file: basename(source), page, box: [l, t, r, b] }
  const others = readFigures(folder).filter(figure => figure.id !== id)
  for (const stale of ['.jpg', '.png']) if (`${id}${stale}` !== name) rmSync(join(dir, `${id}${stale}`), { force: true })
  writeFileSync(join(folder, 'course', 'figures.json'), JSON.stringify([...others, entry], null, 2))
  return { path: join(dir, name), ...entry }
}

/** The names of the figures a lesson shows. */
export const figuresShown = lesson => figuresIn(lesson)

/** What to send BlackboardLM about the figures a lesson shows: their names and sizes, not their files. */
export function figuresFor(folder, lesson) {
  const shown = new Set(figuresShown(lesson))
  return readFigures(folder).filter(figure => shown.has(figure.id)).map(({ id, width, height, what, file, page, box }) => ({ id, width, height, ...(what ? { what } : {}), file, page, box }))
}

/** Uploads the files of a lesson's figures to a course on BlackboardLM. Returns the names that did not go through. */
export async function uploadFigures(site, courseId, folder, lesson) {
  const shown = new Set(figuresShown(lesson))
  const failed = []
  for (const figure of readFigures(folder).filter(entry => shown.has(entry.id))) {
    const bytes = readFileSync(join(folder, 'course', 'figures', figure.name))
    let ok = false
    for (let attempt = 0; attempt < 2 && !ok; attempt += 1) {
      try {
        const response = await fetch(`${site}/api/courses/${courseId}/figures/${figure.id}`, {
          method: 'PUT',
          headers: withKey(site, { 'content-type': figure.name.endsWith('.png') ? 'image/png' : 'image/jpeg' }),
          body: bytes,
          signal: AbortSignal.timeout(60_000),
        })
        ok = response.ok
      } catch {
        // Tried once more below.
      }
    }
    if (!ok) failed.push(figure.id)
  }
  return failed
}

/** How to use figures, said to Claude. `run` is the start of the command, up to the action's name. */
export function figureHelp(folder, run) {
  const uploads = listUploads(folder)
  if (uploads.length === 0) return ''
  const have = readFigures(folder)
  const used = readUsed(folder)
  return `THEIR MATERIAL: READ IT AGAIN FOR THIS CHAPTER

The learner uploaded: ${uploads.map(file => `${file.name} (${file.path})`).join(', ')}. Your notes in source-notes.md are a summary; the chapter is written from the material itself. Before you plan this chapter's scenes:
1. Find its pages. The "where" of each idea this chapter teaches, in knowledge-graph.json, names the section, example or page. Page numbers printed in a book can differ from the PDF's own page numbers: look at one page first (step 1 under figures, below) to find the difference.
2. Read those pages again, in full (for a PDF, the pages parameter of Read, 20 at a time), and a page either side if an example or figure runs over. Read no more than this chapter needs.
3. Take from them what this chapter needs: the material's own explanation, its worked examples and its figures. Choose a few strong ones. Many books have far more examples than a chapter can use, so never try to use them all. Read its exercises only to see which kinds of problem matter and what is typical.
4. Write every practice problem yourself, as the guide says: never copy an exercise's wording, and never mention the book, a page or an exercise number to the learner. Where the material has no example that fits, make one yourself. Work out every number in a lesson, the book's and your own, before you write it in. For anything beyond a single sum, run a short JavaScript script that prints the numbers:
   ${run('calc')} '<script>'
   It runs plain JavaScript (console.log to print) with no files and no internet, for 10 seconds at most. Put the whole script in single quotes, and use only double quotes inside it.
5. Write down what you used in course/used.json, adding to what is there: a list of {"chapter": <its number>, "piece": "<what, with where it is, such as Example 4.1, p. 76>", "as": "explained" | "worked" | "question" | "figure"}. Pieces you made yourself are not listed.
${used.length ? `\nAlready used by earlier chapters, so do not use these again as worked examples or questions (a figure can be shown again): ${used.map(entry => `${entry.piece} (chapter ${entry.chapter}, ${entry.as})`).join('; ')}.\n` : ''}
FIGURES FROM THEIR MATERIAL

A lesson can show a real figure from it (a map, a chart, a diagram, a photograph) and draw on top of it. Use one where seeing the real thing teaches more than a sketch would; the guide says how to place it and draw on it ("Figures from the learner's material").

To get a figure, run these commands exactly as written, changing only the parts in < >:
1. Look at the page:   ${run('page')} <file> <page number>
   It prints the path of a picture of that page. Read that picture.
2. Cut the figure out: ${run('crop')} <file> <page number> <left> <top> <right> <bottom> <id> <a few words on what it shows>
   The box is 0 to 1000 across and down the page: left edge 0, right edge 1000, top 0, bottom 1000. Leave a little margin, and leave out captions and legends unless the lesson needs them. Cut only the part the lesson needs: a tighter crop shows bigger on the board, and the same page can be cut more than once under different ids. The id is a short name you choose, lowercase with hyphens, such as map-east.
   It prints the path of the figure. Read it, to check nothing is cut off and to see where things are on it. If it is wrong, run the command again with a better box and the same id.
${have.length ? `\nFigures already cut for this course, which you can show again by id: ${have.map(figure => `${figure.id} (${figure.what || 'no description'})`).join('; ')}.\n` : ''}`
}

// ---- run by hand, or by Claude

// True when this file is the program being run, not a library another program loaded. The two
// paths are compared as real paths, so it still works when the plugin is reached through a link.
const isMain = (() => {
  try {
    return realpathSync(resolve(process.argv[1] ?? '')) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
})()

if (isMain) {
  const args = process.argv.slice(2)
  const flag = args.indexOf('--folder')
  const chosen = flag >= 0 ? args.splice(flag, 2)[1] : undefined
  const [action, ...rest] = args
  try {
    const folder = workFolder(chosen)
    if (action === 'list') {
      console.log(`Uploads: ${listUploads(folder).map(file => file.name).join(', ') || 'none'}\nFigures: ${readFigures(folder).map(figure => `${figure.id} (${figure.width} x ${figure.height})`).join(', ') || 'none'}`)
    } else if (action === 'page') {
      const page = renderPage(folder, rest[0], rest[1])
      console.log(`PAGE ${page.path}\n${page.width} x ${page.height} pixels. Read that file to look at the page. A crop box is left top right bottom, each 0 to 1000 across and down this page.`)
    } else if (action === 'crop') {
      const figure = cropFigure(folder, rest[0], rest[1], rest.slice(2, 6), rest[6], rest.slice(7).join(' '))
      console.log(`FIGURE ${figure.id} saved: ${figure.path}\n${figure.width} x ${figure.height} pixels. Read that file to check it. Places on it are 0 to 1000 across and down this picture.`)
    } else if (action === 'calc') {
      console.log(calculate(rest.join(' ')))
    } else {
      throw new Problem('Use: list | page <file> <page> | crop <file> <page> <left> <top> <right> <bottom> <id> [what it shows] | calc <script>')
    }
  } catch (error) {
    console.log(`PROBLEM ${error instanceof Problem ? error.message : String(error.message ?? error)}`)
    process.exit(1)
  }
}
