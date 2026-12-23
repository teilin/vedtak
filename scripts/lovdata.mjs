// Reads Lovdata's open data (current laws and central regulations, NLOD 2.0) from data-raw/,
// counts them, finds a few honest curiosities, and verifies the hall of fame:
// every rule must still be in force and every quote must appear word for word in the text.
// Run `make data-download` first. Writes public/data/lovdata.json and public/data/halloffame.json.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const RAW = new URL('../data-raw/', import.meta.url).pathname;
const X = `${RAW}x/`;
const OUT = new URL('../public/data/', import.meta.url).pathname;

for (const f of ['gjeldende-lover', 'gjeldende-sentrale-forskrifter']) {
  if (!existsSync(`${RAW}${f}.tar.bz2`)) throw new Error(`Missing data-raw/${f}.tar.bz2: run make data-download`);
}
mkdirSync(X, { recursive: true });
execFileSync('tar', ['xjf', `${RAW}gjeldende-lover.tar.bz2`, '-C', X]);
execFileSync('tar', ['xjf', `${RAW}gjeldende-sentrale-forskrifter.tar.bz2`, '-C', X]);

const decode = (s) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
const clean = (s) => decode(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const field = (html, cls) => {
  const m = html.match(new RegExp(`<dd class="${cls}">(.*?)</dd>`, 's'));
  return m ? clean(m[1]) : null;
};

function readDoc(dir, file) {
  const html = readFileSync(`${X}${dir}/${file}`, 'utf8');
  const body = html.match(/<main[^>]*>(.*)<\/main>/s)?.[1] ?? '';
  const text = clean(body);
  return {
    refid: field(html, 'refid'),
    title: field(html, 'title'),
    short: field(html, 'titleShort'),
    ministry: field(html, 'ministry'),
    inForce: field(html, 'dateInForce'),
    lastChange: field(html, 'lastChangeInForce'),
    text,
    words: text ? text.split(' ').length : 0,
  };
}

const docs = { NL: [], SF: [] };
for (const [base, dir] of [
  ['NL', 'nl'],
  ['SF', 'sf'],
]) {
  for (const f of readdirSync(`${X}${dir}`).filter((f) => f.endsWith('.xml'))) docs[base].push(readDoc(dir, f));
}

const dateOf = (refid) => refid?.match(/(\d{4}-\d{2}-\d{2})/)?.[1] ?? '9999';
const byDate = (a, b) => dateOf(a.refid).localeCompare(dateOf(b.refid));
const pick = (d, base) => ({
  refid: d.refid,
  title: d.title,
  url: `https://lovdata.no/dokument/${base}/${d.refid}`,
});

const curiosities = {};
for (const base of ['NL', 'SF']) {
  const list = [...docs[base]].sort(byDate);
  const longest = [...docs[base]].sort((a, b) => b.words - a.words)[0];
  const temporary = docs[base].filter((d) => /midlertidig/i.test(d.title ?? ''));
  const oldestTemporary = [...temporary].sort(byDate)[0];
  curiosities[base] = {
    count: docs[base].length,
    totalWords: docs[base].reduce((s, d) => s + d.words, 0),
    oldest: pick(list[0], base),
    longest: { ...pick(longest, base), words: longest.words },
    temporaryInTitle: temporary.length,
    oldestTemporary: oldestTemporary ? pick(oldestTemporary, base) : null,
  };
}

// The regulations archive also holds delegations (del/), instructions (ins/) and decisions
// adopted by Stortinget (stv/). They are counted separately, not as regulations.
const otherDirs = { del: 'Delegeringsvedtak', ins: 'Instrukser', stv: 'Annet (STV)' };
const other = Object.entries(otherDirs).map(([dir, label]) => ({
  type: dir,
  label,
  count: existsSync(`${X}${dir}`) ? readdirSync(`${X}${dir}`).filter((f) => f.endsWith('.xml')).length : 0,
}));

// Never add a count by year adopted: repealed rules have vanished from the archive, so such a chart
// would fake an explosion. See CLAUDE.md, Honesty rules.

// Hall of fame verification.
const hof = JSON.parse(readFileSync(new URL('../data/halloffame.json', import.meta.url), 'utf8'));
const index = new Map([...docs.NL, ...docs.SF].map((d) => [d.refid, d]));
const failures = [];
const verified = hof.map((rule) => {
  const doc = index.get(rule.refid);
  if (!doc) {
    failures.push(`${rule.id}: ${rule.refid} is not in Lovdata's current laws/regulations`);
    return { ...rule, verified: false };
  }
  for (const q of rule.quotes) {
    if (!doc.text.includes(q)) failures.push(`${rule.id}: quote not found verbatim: "${q}"`);
  }
  return {
    ...rule,
    title: doc.title,
    ministry: doc.ministry,
    inForceFrom: doc.inForce,
    url: `https://lovdata.no/dokument/${rule.base}/${rule.refid}`,
    verified: true,
  };
});
if (failures.length) {
  console.error('Hall of fame verification FAILED:\n  ' + failures.join('\n  '));
  process.exit(1);
}

const stamp = {
  source: 'Lovdata, offentlige data (NLOD 2.0)',
  url: 'https://api.lovdata.no/publicData',
  fetched: new Date().toISOString().slice(0, 10),
  note: 'Gjeldende lover og sentrale forskrifter. Lokale forskrifter er ikke med.',
};

// Approximate historic counts from Lovdata's annual reports. Not comparable with the counts above:
// these include local regulations, and counting methods differ between years.
const history = {
  source: 'Lovdatas årsmeldinger (avrundede tall)',
  note: 'Omfatter også lokale forskrifter. Tallene er avrundet og definisjonene kan variere mellom år.',
  points: [
    { year: 2001, laws: 715, regulations: 11500, url: 'https://lovdata.no/static/file/845/aa-2001.pdf' },
    { year: 2009, laws: 780, regulations: 11000, url: null },
    { year: 2011, laws: 700, regulations: 11500, url: null },
    { year: 2015, laws: 700, regulations: 11350, url: null },
    { year: 2022, laws: 795, regulations: 15000, url: 'https://lovdata.no/static/file/3364/lovdata_arsmelding_2022.pdf', lawsNote: 'litt under 800' },
  ],
};

mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}lovdata.json`, JSON.stringify({ meta: stamp, laws: curiosities.NL, regulations: curiosities.SF, other, history }, null, 1) + '\n');
writeFileSync(`${OUT}halloffame.json`, JSON.stringify({ meta: stamp, rules: verified }, null, 1) + '\n');
console.log(`  laws in force: ${curiosities.NL.count}, central regulations: ${curiosities.SF.count}`);
console.log(`  hall of fame: ${verified.length} rules verified`);
console.log('  wrote public/data/lovdata.json, public/data/halloffame.json');
