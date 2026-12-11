#!/usr/bin/env node
/**
 * Downloads the sliced Noto Serif SC/TC (400 + 600) stylesheet from Google Fonts
 * and self-hosts every slice, so the site never falls back to a system font.
 *
 * Every slice ships with its own `unicode-range`, so a page only downloads the
 * slices whose characters it actually renders, yet any character added later is
 * still covered — nothing has to be re-subset when content changes.
 *
 * Usage: node scripts/sync-serif-fonts.mjs
 */
import { mkdir, writeFile, readdir, rm } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'public', 'fonts', 'serif');
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const FACES = [
  { family: 'Noto Serif SC', weight: 400, slug: 'sc-400', path: 'Noto+Serif+SC' },
  { family: 'Noto Serif SC', weight: 600, slug: 'sc-600', path: 'Noto+Serif+SC' },
  { family: 'Noto Serif TC', weight: 400, slug: 'tc-400', path: 'Noto+Serif+TC' },
  { family: 'Noto Serif TC', weight: 600, slug: 'tc-600', path: 'Noto+Serif+TC' },
];

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

let css = `/* Pulled from Google Fonts by scripts/sync-serif-fonts.mjs. Do not edit by hand. */\n`;
let total = 0;

for (const face of FACES) {
  const url = `https://fonts.googleapis.com/css2?family=${face.path}:wght@${face.weight}&display=swap`;
  const sheet = await fetchText(url);
  const blocks = [...sheet.matchAll(/@font-face\s*\{([\s\S]*?)\}/g)].map((m) => m[1]);
  if (!blocks.length) throw new Error(`no @font-face in ${url}`);

  let index = 0;
  for (const body of blocks) {
    const src = body.match(/url\((https:\/\/[^)]+\.woff2)\)/);
    if (!src) continue;
    const file = `${face.slug}-${String(index).padStart(3, '0')}.woff2`;
    const bin = await fetch(src[1], { headers: { 'User-Agent': UA } });
    if (!bin.ok) throw new Error(`${bin.status} ${src[1]}`);
    const buf = Buffer.from(await bin.arrayBuffer());
    await writeFile(join(outDir, file), buf);
    total += buf.length;
    css +=
      `@font-face{font-family:"${face.family}";font-style:normal;font-weight:${face.weight};` +
      `font-display:swap;src:url("./${file}") format("woff2");` +
      body.replace(/[\s\S]*?unicode-range:/, 'unicode-range:').replace(/\s+/g, ' ').trim() +
      `}\n`;
    index += 1;
  }
  console.log(`${face.family} ${face.weight}: ${index} slices`);
}

await writeFile(join(outDir, 'serif.css'), css);
const files = await readdir(outDir);
console.log(`wrote ${files.length - 1} font files, ${(total / 1048576).toFixed(2)} MiB total, css ${(css.length / 1024).toFixed(0)} KiB`);
