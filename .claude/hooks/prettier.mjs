// Claude Code PostToolUse hook: formats the file Claude just wrote or edited with the
// project's pinned Prettier, so edits always match `pnpm format`. Never fails the tool
// call; files Prettier can't parse or is told to ignore are left as they are.

import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import path from "node:path"

const projectDir = path.resolve(process.env.CLAUDE_PROJECT_DIR || process.cwd())
const prettier = path.join(projectDir, "node_modules", "prettier", "bin", "prettier.cjs")

let input = ""
for await (const chunk of process.stdin) input += chunk

let file
try {
  const payload = JSON.parse(input)
  file = payload.tool_response?.filePath ?? payload.tool_input?.file_path
} catch {
  process.exit(0)
}

if (typeof file !== "string" || !existsSync(prettier)) process.exit(0)
const target = path.resolve(file)
const relative = path.relative(projectDir, target)
// Only files inside this project; never environment files.
if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) process.exit(0)
if (path.basename(target).startsWith(".env")) process.exit(0)

try {
  // --ignore-unknown skips file types Prettier doesn't handle; .prettierignore and .gitignore still apply.
  execFileSync(process.execPath, [prettier, "--write", "--ignore-unknown", "--log-level", "warn", target], {
    cwd: projectDir,
    stdio: ["ignore", "ignore", "pipe"],
    timeout: 30_000,
  })
} catch (error) {
  // A syntax error in the edited file: report it without blocking.
  const message = String(error.stderr || error.message || "")
    .trim()
    .split("\n")[0]
  if (message) console.error(`prettier: ${message}`)
}
process.exit(0)
