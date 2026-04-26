/**
 * ZTools Icon Generator
 * Generates all required PNG icon sizes for Windows, macOS, iOS, and Android
 * using @resvg/resvg-js (WASM-based, cross-platform, no native deps required)
 *
 * Usage:
 *   cd build/__icongen
 *   npm install
 *   node gen.mjs
 */

import { Resvg } from '@resvg/resvg-js';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// ── Paths ──────────────────────────────────────────────────────────────────
const BUILD_DIR   = resolve(__dirname, '..');
const ANDROID_DIR = resolve(BUILD_DIR, 'android', 'app', 'src', 'main', 'res');

// Read master SVG
const SVG_PATH = resolve(BUILD_DIR, 'ztool-icon.svg');
const SVG      = readFileSync(SVG_PATH, 'utf8');

// ── Renderer ───────────────────────────────────────────────────────────────
/**
 * Render SVG → PNG Buffer at the given pixel size (square).
 * @param {number} size  Target width = height in pixels.
 * @returns {Buffer}
 */
function renderPNG(size) {
  const resvg = new Resvg(SVG, {
    fitTo: { mode: 'width', value: size },
    // Keep the SVG's own background; do not force transparency.
    background: undefined,
    font: { loadSystemFonts: false },
  });
  const rendered = resvg.render();
  return rendered.asPng();
}

// ── Helpers ────────────────────────────────────────────────────────────────
function ensureDir(dir) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function write(filePath, buf) {
  ensureDir(dirname(filePath));
  writeFileSync(filePath, buf);
  const kb = (buf.length / 1024).toFixed(1);
  console.log(`  ✓  ${filePath.replace(BUILD_DIR, 'build')}  (${kb} KB)`);
}

// ── Icon targets ───────────────────────────────────────────────────────────

const targets = [
  // ── Main source icon (used by wails3 generate icons for ICO + ICNS) ──
  {
    path: resolve(BUILD_DIR, 'appicon.png'),
    size: 1024,
  },

  // ── iOS ───────────────────────────────────────────────────────────────
  {
    path: resolve(BUILD_DIR, 'ios', 'icon.png'),
    size: 1024,
  },

  // ── Android mipmap — ic_launcher (square / adaptive foreground) ───────
  { path: resolve(ANDROID_DIR, 'mipmap-mdpi',    'ic_launcher.png'), size: 48  },
  { path: resolve(ANDROID_DIR, 'mipmap-hdpi',    'ic_launcher.png'), size: 72  },
  { path: resolve(ANDROID_DIR, 'mipmap-xhdpi',   'ic_launcher.png'), size: 96  },
  { path: resolve(ANDROID_DIR, 'mipmap-xxhdpi',  'ic_launcher.png'), size: 144 },
  { path: resolve(ANDROID_DIR, 'mipmap-xxxhdpi', 'ic_launcher.png'), size: 192 },

  // ── Android mipmap — ic_launcher_round (circular variant) ─────────────
  // Android clips the image to a circle at runtime; same source PNG is fine.
  { path: resolve(ANDROID_DIR, 'mipmap-mdpi',    'ic_launcher_round.png'), size: 48  },
  { path: resolve(ANDROID_DIR, 'mipmap-hdpi',    'ic_launcher_round.png'), size: 72  },
  { path: resolve(ANDROID_DIR, 'mipmap-xhdpi',   'ic_launcher_round.png'), size: 96  },
  { path: resolve(ANDROID_DIR, 'mipmap-xxhdpi',  'ic_launcher_round.png'), size: 144 },
  { path: resolve(ANDROID_DIR, 'mipmap-xxxhdpi', 'ic_launcher_round.png'), size: 192 },
];

// ── Main ───────────────────────────────────────────────────────────────────
console.log('\nZTools Icon Generator');
console.log('═'.repeat(52));
console.log(`Source SVG : ${SVG_PATH}`);
console.log(`Targets    : ${targets.length} files\n`);

// Cache rendered buffers by size to avoid re-rendering the same size twice.
const cache = new Map();

for (const { path: filePath, size } of targets) {
  if (!cache.has(size)) {
    cache.set(size, renderPNG(size));
  }
  write(filePath, cache.get(size));
}

console.log('\n✅  All icons generated successfully.');
console.log('\nNext step — run in the build/ directory:');
console.log('  wails3 generate icons -input appicon.png -macfilename darwin/icons.icns -windowsfilename windows/icon.ico -iconcomposerinput appicon.icon -macassetdir darwin\n');
