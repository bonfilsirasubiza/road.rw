#!/usr/bin/env node
// frontend/scripts/check-conflicts.mjs
//
// Merge-conflict guard. A leftover conflict marker breaks the Vite/React build
// with an "Unexpected token" overlay on every route, so CI and the local gate
// must fail loudly.
//
// Run:  node scripts/check-conflicts.mjs   (or `npm run check:conflicts`)

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, extname, relative } from 'node:path'

const ROOT = process.cwd()
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.git', 'coverage', 'playwright-report', 'test-results'])
const CODE_EXT = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.css', '.html', '.json', '.vue', '.svelte'])

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    let st
    try { st = statSync(full) } catch { continue }
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue
      walk(full, out)
    } else {
      const ext = extname(entry)
      if (CODE_EXT.has(ext) || ext === '.md') out.push({ full, ext })
    }
  }
  return out
}

const START = /^<<<<<<< /
const MID = /^=======$/
const END = /^>>>>>>> /

const violations = []
for (const { full, ext } of walk(ROOT)) {
  let lines
  try { lines = readFileSync(full, 'utf8').split(/\r?\n/) } catch { continue }
  lines.forEach((line, i) => {
    const isCode = CODE_EXT.has(ext)
    if (START.test(line) || END.test(line) || (isCode && MID.test(line))) {
      violations.push(`${relative(ROOT, full)}:${i + 1}  ${line.slice(0, 40)}`)
    }
  })
}

if (violations.length) {
  console.error(`\n✖ Conflict markers: ${violations.length} leftover marker(s). Resolve them before building.\n`)
  for (const v of violations) console.error('  ' + v)
  console.error('')
  process.exit(1)
}

console.log('✔ No conflict markers.')
