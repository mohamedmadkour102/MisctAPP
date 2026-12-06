// Project audit: i18n parity + used keys exist + RTL-unsafe / off-token classes.
// Run: node scripts/check.mjs
import { build } from 'esbuild';
import { readFileSync, readdirSync, statSync, mkdtempSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const tmp = mkdtempSync(join(tmpdir(), 'misct-check-'));
let problems = 0;
const report = (title, list, max = 40) => {
  if (!list.length) return console.log(`ok   ${title}`);
  problems += list.length;
  console.log(`FAIL ${title} (${list.length})`);
  list.slice(0, max).forEach((x) => console.log(`     ${x}`));
  if (list.length > max) console.log(`     … ${list.length - max} more`);
};

async function load(lang) {
  const outfile = join(tmp, `${lang}.mjs`);
  await build({ entryPoints: [join(root, `src/i18n/locales/${lang}/index.ts`)], bundle: true, format: 'esm', outfile, logLevel: 'silent' });
  return (await import(pathToFileURL(outfile).href)).default;
}
const flatten = (o, p = '', out = {}) => {
  for (const [k, v] of Object.entries(o)) typeof v === 'string' ? (out[p ? `${p}.${k}` : k] = v) : flatten(v, p ? `${p}.${k}` : k, out);
  return out;
};
const PLURAL = /_(zero|one|two|few|many|other)$/;
const base = (k) => k.replace(PLURAL, '');

const en = flatten(await load('en'));
const ar = flatten(await load('ar'));
const enBase = new Set(Object.keys(en).map(base));
const arBase = new Set(Object.keys(ar).map(base));
report('keys missing in Arabic', [...enBase].filter((k) => !arBase.has(k)));
report('keys missing in English', [...arBase].filter((k) => !enBase.has(k)));
report('Arabic plural without _other', [...new Set(Object.keys(ar).filter((k) => PLURAL.test(k)).map(base))].filter((k) => !(`${k}_other` in ar)));
report('English plural without _other', [...new Set(Object.keys(en).filter((k) => PLURAL.test(k)).map(base))].filter((k) => !(`${k}_other` in en)));
const params = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
report('placeholder mismatch en/ar', Object.keys(en).filter((k) => k in ar && !PLURAL.test(k) && params(en[k]) !== params(ar[k])).map((k) => `${k}: {${params(en[k])}} vs {${params(ar[k])}}`));
report('Arabic value identical to English (untranslated?)', Object.keys(en).filter((k) => k in ar && en[k] === ar[k] && !/[@{]|https?:|\.(pdf|docx?|zip|png|jpe?g)/i.test(en[k]) && /[a-z]{4,}/i.test(en[k]) && !/^[A-Z0-9 ·%{}()./:+-]+$/.test(en[k]) && !['MISCT', 'Zoom', 'XP', 'PDF', 'English', 'Excel', 'Word', 'Google Meet', 'Teams'].some((w) => en[k].trim() === w)));

const files = [];
const walk = (dir) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(f) && !p.includes(`${join('i18n', 'locales')}`) && !p.includes(join('data', 'content')) && !p.includes(join('national', 'data'))) files.push(p);
  }
};
walk(join(root, 'src'));

const missing = [];
const unsafe = [];
const offToken = [];
const clamp = [];
for (const file of files) {
  // keep line numbers: blank out comment lines instead of dropping them
  const src = readFileSync(file, 'utf8')
    .split('\n')
    .map((l) => (/^\s*(\*|\/\/|\/\*)/.test(l) ? '' : l))
    .join('\n');
  const rel = relative(root, file).split(String.fromCharCode(92)).join('/');
  for (const m of src.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) {
    const key = m[1];
    if (key.endsWith('.')) continue; // dynamic prefix
    if (!enBase.has(key)) missing.push(`${rel}: ${key}`);
  }
  src.split('\n').forEach((line, i) => {
    if (!/className|cn\(|class=/.test(line) && !/'[^']*\b(bg|text|border)-/.test(line)) return;
    const strings = [...line.matchAll(/["'`]([^"'`]*)["'`]/g)].map((m) => m[1]).join(' ');
    const bad = strings.match(/(?<![\w-])(?:[a-z-]+:)*-?(?:pl|pr|ml|mr)-(?:\d|\[|px|auto)[\w.\[\]-]*|(?<![\w-:])(?:left|right)-(?:\d|\[|px|auto|full|1\/2)[\w./\[\]-]*|text-(?:left|right)\b|rounded-(?:l|r|tl|tr|bl|br)-|border-(?:l|r)(?:-|\b)(?!ine)/g);
    if (bad) unsafe.push(`${rel}:${i + 1}: ${[...new Set(bad)].join(' ')}`);
    const colour = strings.match(/(?:bg|text|border|ring|fill|stroke|from|to|via)-(?:\[#|(?:gray|slate|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d)|#[0-9a-fA-F]{6}\b|bg-gradient/g);
    if (colour && !rel.includes('presentation/') && !/theme-color/.test(line)) offToken.push(`${rel}:${i + 1}: ${[...new Set(colour)].join(' ')}`);
    if ([...line.matchAll(/["'`]([^"'`]*)["'`]/g)].some((m) => /line-clamp-\d/.test(m[1]) && /(^|\s)block(\s|$)/.test(m[1]))) clamp.push(`${rel}:${i + 1}`);
  });
}
report('t() keys that do not exist', [...new Set(missing)]);
report('RTL-unsafe utilities (use ps/pe/ms/me/start/end)', unsafe);
report('colours outside the token set', offToken);
report('`block` combined with line-clamp (clamp is lost)', clamp);

rmSync(tmp, { recursive: true, force: true });
console.log(problems ? `\n${problems} problem(s)` : '\nAll checks passed');
process.exit(problems ? 1 : 0);
