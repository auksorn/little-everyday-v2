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
  return execFileSync(command, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' })
}

console.log('▶ Building production bundle…')
run('npm', ['run', 'build'])

console.log('▶ Preparing gh-pages branch content…')
const staging = await mkdtemp(path.join(tmpdir(), 'little-everyday-v2-pages-'))
try {
  await cp(dist, staging, { recursive: true })
  await writeFile(path.join(staging, '.nojekyll'), '')
  run('git', ['init', '-b', 'gh-pages'], staging)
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
