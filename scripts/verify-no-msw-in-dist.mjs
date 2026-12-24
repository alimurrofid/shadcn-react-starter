import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const DIST_DIR = path.resolve(process.cwd(), 'dist')
const FORBIDDEN_PATTERNS = [
  /\bsetupWorker\b/i,
  /mockServiceWorker/i,
  /msw\/(?:browser|core|http)/i,
  /['"`]msw['"`]/i,
]
// Match whole filenames (not hashes that happen to contain "msw", e.g. chunk-Bmsw9f7f.js).
const FORBIDDEN_FILENAMES = [
  /^msw(\.[a-z0-9]+)?$/i,
  /^mockserviceworker\.[a-z0-9]+$/i,
  /^enable-mocking\.[a-z0-9]+$/i,
]

function collectFiles(dir) {
  const results = []
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry)
    const stats = statSync(fullPath)
    if (stats.isDirectory()) {
      results.push(...collectFiles(fullPath))
    } else {
      results.push(fullPath)
    }
  }
  return results
}

const files = collectFiles(DIST_DIR)
const violations = []

for (const file of files) {
  const rel = path.relative(DIST_DIR, file)
  const basename = path.basename(rel)
  if (FORBIDDEN_FILENAMES.some((pattern) => pattern.test(basename))) {
    violations.push(`Forbidden file in dist: ${rel}`)
  }

  if (/\.(js|mjs|cjs|css|html|json)$/i.test(file)) {
    const content = readFileSync(file, 'utf8')
    for (const pattern of FORBIDDEN_PATTERNS) {
      if (pattern.test(content)) {
        violations.push(`Forbidden pattern ${pattern} in ${rel}`)
      }
    }
  }
}

if (violations.length > 0) {
  process.stderr.write(
    `MSW leak check failed:\n${violations.map((v) => `  - ${v}`).join('\n')}\n`
  )
  process.exit(1)
}

process.stdout.write(
  `Verified ${files.length} dist artifacts contain zero MSW references.\n`
)
