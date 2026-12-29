// Builds the app and publishes dist/ to the `gh-pages` branch so GitHub Pages
// can serve it without GitHub Actions (Pages source: branch gh-pages, /).
//
// Usage: npm run deploy
// Requires: git remote `origin` pointing at the GitHub repo.
import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')

function run(command, args, cwd = root) {
  return execFileSync(command, args, { cwd, stdio: 'inherit' })
}

// npm on Windows is a .cmd shim that Node only launches through a shell.
function runNpm(args) {
  return execFileSync('npm', args, { cwd: root, stdio: 'inherit', shell: true })
}

console.log('▶ Building production bundle…')
runNpm(['run', 'build'])

console.log('▶ Preparing gh-pages branch content…')
const originUrl = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8' }).trim()
const staging = await mkdtemp(path.join(tmpdir(), 'little-everyday-v2-pages-'))
try {
  await cp(dist, staging, { recursive: true })
  await writeFile(path.join(staging, '.nojekyll'), '')
  run('git', ['init', '-b', 'gh-pages'], staging)
  run('git', ['remote', 'add', 'origin', originUrl], staging)
  run('git', ['config', 'user.name', 'little-everyday-v2 deploy'], staging)
  run('git', ['config', 'user.email', 'actions@users.noreply.github.com'], staging)
  run('git', ['add', '-A'], staging)
  run('git', ['commit', '-m', `deploy: publish ${new Date().toISOString()}`], staging)
  console.log('▶ Pushing to origin/gh-pages…')
  run('git', ['push', '--force', 'origin', 'gh-pages'], staging)
} finally {
  await rm(staging, { recursive: true, force: true })
}

console.log('✔ Published. Pages URL: https://auksorn.github.io/little-everyday-v2/')
