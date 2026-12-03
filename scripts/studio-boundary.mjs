// Studio is a separate version: it must never change the original portfolio.
// Fails if any protected path differs from the base (default origin/main), staged, unstaged or untracked.
// Usage: node scripts/studio-boundary.mjs [base]
import { execFileSync } from 'node:child_process';

const base = process.argv[2] || 'origin/main';
const PROTECTED = [
  'index.html', 'templates/quiet', 'templates/ocean', 'src', 'package.json', 'package-lock.json', 'PRODUCT.md',
  'public', ':(exclude)public/studio', 'scripts', ':(exclude)scripts/studio-*', 'tests', ':(exclude)tests/studio.*',
];
// README.md is the repository's front page, not the original portfolio: Chief asked for it to describe Studio
// (2026-12-04), so it is no longer protected.
// The one shared line Chief approved: vite.config.js may differ only by Studio's build entry.
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });

const changed = git('diff', '--name-only', base, '--', ...PROTECTED).split('\n').filter(Boolean);
const untracked = git('ls-files', '--others', '--exclude-standard', '--', ...PROTECTED).split('\n').filter(Boolean);
const viteDiff = git('diff', base, '--', 'vite.config.js').split('\n')
  .filter((l) => /^[+-](?![+-])/.test(l));
const viteOk = viteDiff.every((l) => l.startsWith('+') && l.includes('templates/studio/index.html'));

const problems = [...changed.map((f) => `changed: ${f}`), ...untracked.map((f) => `added: ${f}`)];
if (!viteOk) problems.push(`vite.config.js differs beyond Studio's entry:\n${viteDiff.join('\n')}`);
if (problems.length) {
  console.error(`Studio boundary broken against ${base}:\n  ${problems.join('\n  ')}`);
  process.exitCode = 1;
} else console.log(`Studio boundary holds against ${base}: the original portfolio is untouched.`);
