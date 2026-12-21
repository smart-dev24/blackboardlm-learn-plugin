// Packs the Liquid Glass kit for the probing window.
//
//   node glass/build.mjs            (the site is looked for at ~/blackboardlm)
//   BLACKBOARDLM_SITE=/path/to/blackboardlm node glass/build.mjs
//
// The kit itself lives in the site, at src/components/liquid-glass, copied from
// liquidglass.onemorethink.dev and never edited. This script reads it from there, with the site's
// own React and Tailwind, and writes two files the window loads:
//   app/vendor/glass.js   bridge.tsx + the kit + React, as one script
//   app/vendor/glass.css  the Tailwind classes the kit uses
// Run it again whenever the kit in the site or bridge.tsx changes.

import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const PLUGIN = dirname(HERE)
const SITE = process.env.BLACKBOARDLM_SITE ?? join(homedir(), 'blackboardlm')
const OUT = join(PLUGIN, 'app', 'vendor')
const need = createRequire(join(SITE, 'package.json'))
const load = async name => import(pathToFileURL(need.resolve(name)).href)

const esbuild = await load('esbuild')
await esbuild.build({
  entryPoints: [join(HERE, 'bridge.tsx')],
  outfile: join(OUT, 'glass.js'),
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  jsx: 'automatic',
  legalComments: 'eof',
  alias: { '@/components/liquid-glass': join(SITE, 'src', 'components', 'liquid-glass') },
  nodePaths: [join(SITE, 'node_modules')],
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
})

const postcss = (await load('postcss')).default
const tailwind = (await load('@tailwindcss/postcss')).default
const input = readFileSync(join(HERE, 'glass.css'), 'utf8').replaceAll('SITE', SITE).replaceAll('PLUGIN', PLUGIN)
// `from` sits inside the site so that "tailwindcss/…" is found in the site's node_modules.
const css = await postcss([tailwind({ optimize: { minify: true } })]).process(input, { from: join(SITE, 'src', 'probe-glass.css'), to: join(OUT, 'glass.css') })
writeFileSync(join(OUT, 'glass.css'), css.css)

const size = file => `${Math.round(readFileSync(join(OUT, file)).length / 1024)} KB`
console.log(`glass.js ${size('glass.js')}, glass.css ${size('glass.css')}`)
