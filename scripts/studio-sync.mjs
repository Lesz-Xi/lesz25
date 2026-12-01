// Write Studio's English edition into templates/studio/index.html, for readers without JavaScript.
// Usage: node scripts/studio-sync.mjs [--check]
import { readFile, writeFile } from 'node:fs/promises';

Object.defineProperty(globalThis, 'navigator', { value: { languages: ['en'], language: 'en' }, configurable: true });
const { content } = await import('../templates/studio/content.js');
const { renderRail, renderStatic } = await import('../templates/studio/render.js');

const c = content('en');
const file = new URL('../templates/studio/index.html', import.meta.url);
const before = await readFile(file, 'utf8');
let after = before;
for (const [name, html] of [['rail', renderRail(c)], ['static', renderStatic(c)]]) {
  const start = `<!-- studio:${name}:start -->`, end = `<!-- studio:${name}:end -->`;
  if (after.split(start).length !== 2 || after.split(end).length !== 2) throw new Error(`Expected one pair of ${name} markers`);
  const from = after.indexOf(start) + start.length, to = after.indexOf(end);
  after = `${after.slice(0, from)}\n${html}\n    ${after.slice(to)}`;
}
if (process.argv.includes('--check')) {
  if (before !== after) { console.error('Studio index.html is stale. Run node scripts/studio-sync.mjs'); process.exitCode = 1; }
  else console.log('Studio index.html matches its renderer.');
} else if (before !== after) {
  await writeFile(file, after);
  console.log('Updated Studio’s English edition.');
} else console.log('Studio index.html already matches its renderer.');
