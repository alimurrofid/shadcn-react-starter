import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const DIST_DIR = path.resolve(process.cwd(), process.argv[2] ?? 'dist')
const SCANNED_FILE_PATTERN = /\.(js|mjs|cjs|html|json)$/i
const ALLOWED_LOCALHOST_SNIPPETS = [
  // @tanstack/router runtime fallback when window.origin is "null" (e.g. opaque origin)
  /window\.origin!==(['"`])null\1\?window\.origin:\1http:\/\/localhost\1/g,
]
const FORBIDDEN_PATTERNS = [
  /\blocalhost\b/i,
  /\b127\.0\.0\.1\b/,
  /\b0\.0\.0\.0\b/,
  /\[::1\]/,
  /\bVITE_USE_MOCK\s*[:=]\s*['"`]?(?:true|!0)\b/i,
  /\buseMock\s*:\s*(?:true|!0)\b/i,
]

function sanitizeAllowedSnippets(content) {
  let sanitized = content
  for (const snippet of ALLOWED_LOCALHOST_SNIPPETS) {
    sanitized = sanitized.replace(snippet, '')
  }
  return sanitized
}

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

function main() {
  const files = collectFiles(DIST_DIR)
  const violations = []

  for (const file of files) {
    if (!SCANNED_FILE_PATTERN.test(file)) continue

    const rel = path.relative(DIST_DIR, file)
    const content = sanitizeAllowedSnippets(readFileSync(file, 'utf8'))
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
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  main()
}
