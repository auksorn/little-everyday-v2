// Generates the PWA icon set and favicon from one vector source.
// Run with: npm run icons
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')
const iconsDir = path.join(publicDir, 'icons')

const SAGE = '#3f6f54'
const SAGE_DEEP = '#2e5740'
const CREAM = '#fbf5e8'

function leaf({ x, y, scale, color, strokeWidth }) {
  return [
    `<g transform="translate(${x} ${y}) scale(${scale}) translate(-12 -12)"`,
    ` fill="none" stroke="${color}" stroke-width="${strokeWidth}"`,
    ' stroke-linecap="round" stroke-linejoin="round">',
    '<path d="M20 4c-9.2 0-14 4.3-14 10.2A6 6 0 0 0 12 20c6.2 0 8-7.3 8-16z"/>',
    '<path d="M4 20.5c2.2-5 5.2-8 10.2-10.2"/>',
    '</g>',
  ].join('')
}

/** Full-bleed square icon: sage field, cream paper card, deep-sage leaf. */
function fullBleedSvg(size) {
  const card = 104
  const cardSize = size - card * 2
  const radius = Math.round(size * 0.16)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${SAGE}"/>
  <rect x="${card}" y="${card}" width="${cardSize}" height="${cardSize}" rx="${radius}" fill="${CREAM}"/>
  <rect x="${card + 10}" y="${card + 10}" width="${cardSize - 20}" height="${cardSize - 20}" rx="${radius - 8}" fill="none" stroke="${SAGE}" stroke-opacity="0.16" stroke-width="${Math.max(2, size * 0.008)}" stroke-dasharray="${Math.max(4, size * 0.02)} ${Math.max(5, size * 0.024)}"/>
  ${leaf({ x: size * 0.5, y: size * 0.495, scale: size * 0.0252, color: SAGE_DEEP, strokeWidth: 2.05 })}
</svg>`
}

/** Maskable icon: content sits inside the central 80% safe zone. */
function maskableSvg(size) {
  const card = 146
  const cardSize = size - card * 2
  const radius = Math.round(cardSize * 0.24)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" fill="${SAGE}"/>
  <rect x="${card}" y="${card}" width="${cardSize}" height="${cardSize}" rx="${radius}" fill="${CREAM}"/>
  ${leaf({ x: size * 0.5, y: size * 0.495, scale: size * 0.0182, color: SAGE_DEEP, strokeWidth: 2.1 })}
</svg>`
}

function faviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="15" fill="${SAGE}"/>
  <rect x="11" y="11" width="42" height="42" rx="11" fill="${CREAM}"/>
  ${leaf({ x: 32, y: 31.5, scale: 1.66, color: SAGE_DEEP, strokeWidth: 2.25 })}
</svg>`
}

async function renderPng(svg, size, file) {
  await sharp(Buffer.from(svg), { density: 384 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(file)
  console.log(`  ✓ ${path.relative(root, file)} (${size}px)`)
}

await mkdir(iconsDir, { recursive: true })

await writeFile(path.join(publicDir, 'favicon.svg'), `${faviconSvg()}\n`, 'utf8')
console.log('  ✓ public/favicon.svg')

await renderPng(fullBleedSvg(192), 192, path.join(iconsDir, 'icon-192.png'))
await renderPng(fullBleedSvg(512), 512, path.join(iconsDir, 'icon-512.png'))
await renderPng(maskableSvg(512), 512, path.join(iconsDir, 'icon-maskable-512.png'))
await renderPng(fullBleedSvg(180), 180, path.join(iconsDir, 'apple-touch-icon.png'))

console.log('Icons generated.')
