import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const DIST_DIR = path.resolve(process.cwd(), 'dist')
const FORBIDDEN_PATTERNS = [
  /\blocalhost\b/i,
  /\b127\.0\.0\.1\b/,
  /\b0\.0\.0\.0\b/,
  /\bVITE_USE_MOCK\s*[:=]\s*['"`]?true\b/i,
  /\buseMock\s*:\s*true\b/i,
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
  if (!/\.(js|mjs|cjs)$/i.test(file)) continue

  const rel = path.relative(DIST_DIR, file)
  const content = readFileSync(file, 'utf8')
  for (const pattern of FORBIDDEN_PATTERNS) {
    if (pattern.test(content)) {
      violations.push(`Forbidden production value ${pattern} in ${rel}`)
    }
  }
}

if (violations.length > 0) {
  process.stderr.write(
    `Production environment check failed:\n${violations
      .map((violation) => `  - ${violation}`)
      .join('\n')}\n`
  )
  process.exit(1)
}

process.stdout.write(
  `Verified ${files.length} dist artifacts contain no localhost/mock API configuration.\n`
)
