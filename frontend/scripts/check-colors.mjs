#!/usr/bin/env node
// frontend/scripts/check-colors.mjs
//
// Palette guard. ROAD.rw allows ONLY white, red (#E11D2E family) and black /
// black-tint neutrals. This script fails (exit 1) if a forbidden hue reappears
// anywhere in the source, tailwind config, or index.html.
//
// Run:  node scripts/check-colors.mjs      (or `npm run check:colors`)
//
// Forbidden: purple, violet, indigo, fuchsia — as hex literals and as Tailwind
// colour-class names. Semantic success/warning/danger greens/ambers/reds are
// allowed (functional status only) and intentionally not matched.

import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, extname, relative } from 'node:path'

const ROOT = process.cwd()
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '.git', 'coverage'])
const SCAN_EXT = new Set(['.js', '.jsx', '.ts', '.tsx', '.css', '.html', '.mjs', '.cjs', '.json'])
const ROOTS = ['src', 'index.html', 'tailwind.config.js']

// Hex literals of the forbidden hues.
const HEX = [
  '#8b5cf6', '#7c3aed', '#a855f7', '#6d28d9', '#5b21b6', '#4c1d95',
  '#6366f1', '#818cf8', '#4f46e5', '#4338ca', '#3730a3',
  '#d946ef', '#c026d3', '#a21caf', '#86198f', '#ede9fe',
  '#2a1f5c', '#332572', '#0b0a1c', '#d7d3ee', '#8a85b3', '#26233f',
]
const HEX_RE = new RegExp(HEX.join('|'), 'i')

// Tailwind colour utility names that carry a forbidden hue.
const HUE = '(violet|purple|indigo|fuchsia)'
const UTILS =
  '(bg|text|border|ring|from|to|via|fill|stroke|shadow|divide|outline|accent|decoration|placeholder|caret|ring-offset)'
const CLASS_RE = new RegExp(`\\b${UTILS}-${HUE}(-\\d{2,3})?\\b`, 'g')

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry.endsWith('.bak')) continue
    const full = join(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(entry)) continue
      walk(full, out)
    } else if (SCAN_EXT.has(extname(entry))) {
      out.push(full)
    }
  }
  return out
}

const files = []
for (const r of ROOTS) {
  try {
    const st = statSync(join(ROOT, r))
    if (st.isDirectory()) walk(join(ROOT, r), files)
    else files.push(join(ROOT, r))
  } catch {
    /* path optional */
  }
}

// Remove JS/CSS comments so prose ("pink-to-purple gradient") can't trip the
// class matcher while real utility classes still get caught.
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1')
}

const violations = []
for (const file of files) {
  const lines = stripComments(readFileSync(file, 'utf8')).split(/\r?\n/)
  lines.forEach((line, i) => {
    if (HEX_RE.test(line)) violations.push(`${relative(ROOT, file)}:${i + 1}  forbidden hex → ${line.trim()}`)
    const m = line.match(CLASS_RE)
    if (m) violations.push(`${relative(ROOT, file)}:${i + 1}  forbidden class ${m.join(', ')} → ${line.trim()}`)
  })
}

if (violations.length) {
  console.error(`\n✖ Palette violation: ${violations.length} forbidden colour reference(s).`)
  console.error('  ROAD.rw allows white, red (#E11D2E) and black/black-tint neutrals only.\n')
  for (const v of violations) console.error('  ' + v)
  console.error('')
  process.exit(1)
}

console.log(`✔ Palette clean — no purple/violet/indigo/fuchsia across ${files.length} files.`)
