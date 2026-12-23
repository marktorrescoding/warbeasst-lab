// Copies the web game into desktop/game for the desktop build, and swaps the Google Fonts
// link for bundled copies so the game runs fully offline.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const out = path.join(here, 'game');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });

// fonts: the exact families and weights the game asks Google for
const fonts = [
  ['Saira Condensed', 'saira-condensed', [600, 700, 800], ['normal']],
  ['Barlow', 'barlow', [400, 600, 700], ['normal']],
  ['Barlow', 'barlow', [400, 600], ['italic']],
];
let css = '';
for (const [family, pkg, weights, styles] of fonts) {
  for (const w of weights) for (const st of styles) {
    const file = `${pkg}-latin-${w}-${st}.woff2`;
    fs.copyFileSync(path.join(here, 'node_modules', '@fontsource', pkg, 'files', file), path.join(out, 'fonts', file));
    css += `@font-face{font-family:'${family}';font-style:${st};font-weight:${w};font-display:swap;src:url(fonts/${file}) format('woff2')}\n`;
  }
}
fs.writeFileSync(path.join(out, 'fonts.css'), css);

let html = fs.readFileSync(path.join(repo, 'index.html'), 'utf8');
const before = html.length;
html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/g, '')
  .replace(/<link href="https:\/\/fonts\.googleapis\.com\/css2[^>]*>/g, '<link href="fonts.css" rel="stylesheet">');
if (html.length === before || /fonts\.googleapis/.test(html)) throw new Error('Could not swap the Google Fonts link for local fonts');
fs.writeFileSync(path.join(out, 'index.html'), html);

fs.cpSync(path.join(repo, 'art'), path.join(out, 'art'), { recursive: true });
console.log('Game copied to', out);
