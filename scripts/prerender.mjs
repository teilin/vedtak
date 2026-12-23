// Pre-renders the React app into dist/index.html so search engines and link previews see the full page.
// Also writes structured data (JSON-LD), dist/sitemap.xml and fills in the meta description from the data.
// Runs after `vite build` (client) and `vite build --ssr` (server bundle in dist-ssr/).
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE_URL = 'https://vedtak.devgeek.io/';
const PUBLISHED = '2026-12-23';

const { render, dataFiles } = await import(pathToFileURL(join(root, 'dist-ssr/entry-server.js')).href);
const data = Object.fromEntries(
  Object.entries(dataFiles).map(([key, file]) => [key, JSON.parse(readFileSync(join(root, 'public/data', file), 'utf8'))]),
);

const appHtml = render(data);

// Newest fetch date across all data files = when the page's facts were last updated.
const modified = Object.values(data)
  .map((d) => d.meta?.fetched)
  .filter(Boolean)
  .sort()
  .pop();

const nb = (n) => Math.round(n).toLocaleString('nb-NO');
const laws = data.lovdata.laws.count;
const regs = data.lovdata.regulations.count;
const directors = [...data.healthLeaders.directors.central, ...data.healthLeaders.directors.trusts].reduce(
  (s, r) => s + r.directors,
  0,
);
// Kept under ~160 characters so search engines show all of it.
const description =
  `${nb(laws)} lover, ${nb(regs)} forskrifter, ${nb(directors)} «direktører» i helsesektoren og en potet som har vært ` +
  `midlertidig siden 1996. Satire med ekte tall fra SSB og Lovdata.`;

const sources = [
  ...['sectors', 'population', 'occupations', 'agencies', 'municipal', 'salaries', 'cpi', 'healthStaff'].map((k) => ({
    name: data[k].meta.table,
    url: data[k].meta.url,
    publisher: 'Statistisk sentralbyrå',
  })),
  { name: 'Lovdata, offentlige data: gjeldende lover og sentrale forskrifter', url: data.lovdata.meta.url, publisher: 'Lovdata' },
  { name: 'Statens lederlønnssystem', url: data.sls.meta.url, publisher: 'Digitaliserings- og forvaltningsdepartementet' },
  { name: data.healthLeaders.directors.question, url: data.healthLeaders.directors.url, publisher: 'Stortinget' },
  { name: data.healthLeaders.comms.question, url: data.healthLeaders.comms.url, publisher: 'Stortinget' },
  { name: data.healthLeaders.admin.question, url: data.healthLeaders.admin.url, publisher: 'Stortinget' },
];

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Vedtak',
    url: SITE_URL,
    inLanguage: 'nb-NO',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: 'Vedtak om at Norge har ganske mange regler',
    description,
    inLanguage: 'nb-NO',
    url: SITE_URL,
    mainEntityOfPage: SITE_URL,
    image: `${SITE_URL}og-image.png`,
    datePublished: PUBLISHED,
    dateModified: modified ?? PUBLISHED,
    genre: 'satire',
    keywords: [
      'byråkrati',
      'regelverk',
      'forskrifter',
      'lover',
      'offentlig sektor',
      'statsansatte',
      'lederlønn',
      'helseforetak',
      'Norge',
    ],
    about: [
      { '@type': 'Thing', name: 'Byråkrati i Norge' },
      { '@type': 'Thing', name: 'Lover og forskrifter i Norge' },
      { '@type': 'Thing', name: 'Offentlig sektor i Norge' },
      { '@type': 'Thing', name: 'Helseforetak' },
    ],
    isBasedOn: sources.map((s) => ({
      '@type': 'CreativeWork',
      name: s.name,
      url: s.url,
      publisher: { '@type': 'Organization', name: s.publisher },
    })),
  },
];
const ldTag = `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`;

const indexPath = join(root, 'dist/index.html');
let html = readFileSync(indexPath, 'utf8');
const swap = (from, to) => {
  if (!html.includes(from)) throw new Error(`placeholder not found in dist/index.html: ${from}`);
  html = html.replace(from, to);
};
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
swap('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
html = html.replaceAll('__DESCRIPTION__', esc(description));
html = html.replace('</head>', `    ${ldTag}\n  </head>`);
writeFileSync(indexPath, html);

writeFileSync(
  join(root, 'dist/sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}</loc>
    <lastmod>${modified ?? PUBLISHED}</lastmod>
  </url>
</urlset>
`,
);

rmSync(join(root, 'dist-ssr'), { recursive: true, force: true });
console.log(`prerendered ${Math.round(appHtml.length / 1024)} kB of HTML into dist/index.html, wrote dist/sitemap.xml`);
