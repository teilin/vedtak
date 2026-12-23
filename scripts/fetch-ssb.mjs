// Fetches the SSB tables the site uses and writes them as small JSON files to public/data/.
// Uses SSB's open PxWebApi v2 (no key). Run with: node scripts/fetch-ssb.mjs
import { mkdir, writeFile } from 'node:fs/promises';

const API = 'https://data.ssb.no/api/pxwebapi/v2/tables';
const OUT = new URL('../public/data/', import.meta.url);

/** Query a table. `select` maps variable code -> array of value codes (or ['*']). */
async function query(table, select) {
  const params = new URLSearchParams({ lang: 'no', outputFormat: 'json-stat2' });
  for (const [k, v] of Object.entries(select)) params.append(`valueCodes[${k}]`, v.join(','));
  const url = `${API}/${table}/data?${params}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`SSB ${table}: HTTP ${res.status} ${await res.text()}`);
  const js = await res.json();
  return { ...js, url: `https://www.ssb.no/statbank/table/${table}` };
}

/** Flatten json-stat2 into rows of {dimCode: valueCode, ..., value}. */
function rows(js) {
  const ids = js.id;
  const cats = ids.map((id) => {
    const idx = js.dimension[id].category.index;
    return Object.keys(idx).sort((a, b) => idx[a] - idx[b]);
  });
  const out = [];
  js.value.forEach((value, flat) => {
    const row = { value };
    let rest = flat;
    for (let d = ids.length - 1; d >= 0; d--) {
      const n = js.size[d];
      row[ids[d]] = cats[d][rest % n];
      rest = Math.floor(rest / n);
    }
    out.push(row);
  });
  return out;
}

const label = (js, dim, code) => js.dimension[dim].category.label[code];
const meta = (js, extra = {}) => ({
  table: js.label,
  source: 'Statistisk sentralbyrå (SSB)',
  url: js.url,
  updated: js.updated,
  fetched: new Date().toISOString().slice(0, 10),
  ...extra,
});

async function save(name, data) {
  await writeFile(new URL(name, OUT), JSON.stringify(data, null, 1) + '\n');
  console.log(`  wrote public/data/${name}`);
}

await mkdir(OUT, { recursive: true });

// 1. Employed persons by sector, Q4, whole country, by place of work. 2015+ only:
//    SSB says earlier years are not comparable (new data source from 2015).
{
  const years = Array.from({ length: 11 }, (_, i) => String(2015 + i));
  const js = await query('13472', {
    Region: ['0'],
    NACE2007: ['00-99'],
    Sektor: ['*'],
    ContentsCode: ['SysselEtterArbste'],
    Tid: years,
  });
  const series = {};
  for (const r of rows(js)) {
    (series[r.Sektor] ??= { code: r.Sektor, label: label(js, 'Sektor', r.Sektor), values: {} }).values[r.Tid] =
      r.value;
  }
  await save('sectors.json', {
    meta: meta(js, { note: 'Sysselsatte personer etter arbeidssted, 4. kvartal. Tall før 2015 er ikke sammenlignbare.' }),
    years,
    series: Object.values(series),
  });
}

// 2. Population 1 January (long series).
{
  const years = Array.from({ length: 12 }, (_, i) => String(2015 + i));
  const js = await query('05803', { ContentsCode: ['Personer'], Tid: years });
  const values = Object.fromEntries(rows(js).map((r) => [r.Tid, r.value]));
  await save('population.json', { meta: meta(js, { note: 'Befolkning 1. januar.' }), years, values });
}

// 3. State employees by occupation (4-digit STYRK), whole state, both sexes, annual average.
{
  const js = await query('13050', { Kjonn: ['0'], Yrke: ['*'], ContentsCode: ['Ansatte'], Tid: ['*'] });
  const years = Object.keys(js.dimension.Tid.category.index);
  const occ = {};
  for (const r of rows(js)) {
    (occ[r.Yrke] ??= { code: r.Yrke, label: label(js, 'Yrke', r.Yrke), values: {} }).values[r.Tid] = r.value;
  }
  await save('state-occupations.json', {
    meta: meta(js, { note: 'Antall ansatte i staten, årsgjennomsnitt, begge kjønn. Små tall er avrundet av SSB.' }),
    years,
    occupations: Object.values(occ),
  });
}

// 4. State employees by agency, annual average.
{
  const js = await query('12623', { StatligEnhet: ['*'], ContentsCode: ['Ansatte'], Tid: ['*'] });
  const years = Object.keys(js.dimension.Tid.category.index);
  const units = {};
  for (const r of rows(js)) {
    (units[r.StatligEnhet] ??= {
      code: r.StatligEnhet,
      label: label(js, 'StatligEnhet', r.StatligEnhet).replace(/^¬\s*/, '').trim(),
      sub: label(js, 'StatligEnhet', r.StatligEnhet).startsWith('¬'),
      values: {},
    }).values[r.Tid] = r.value;
  }
  await save('state-agencies.json', {
    meta: meta(js, {
      note: 'Antall ansatte i staten etter enhet, årsgjennomsnitt. Omorganiseringer gjør at enheter kan oppstå og forsvinne.',
    }),
    years,
    units: Object.values(units),
  });
}

// 5. Municipal sector employees by function, whole country.
{
  const js = await query('11917', {
    KOKfunksjon0000: ['*'],
    KOKkommuneregion0000: ['EAK'],
    ContentsCode: ['KOSsysselsette0000'],
    Tid: ['*'],
  });
  const years = Object.keys(js.dimension.Tid.category.index);
  const fn = {};
  for (const r of rows(js)) {
    (fn[r.KOKfunksjon0000] ??= {
      code: r.KOKfunksjon0000,
      label: label(js, 'KOKfunksjon0000', r.KOKfunksjon0000),
      values: {},
    }).values[r.Tid] = r.value;
  }
  await save('municipal-functions.json', {
    meta: meta(js, { note: 'Sysselsatte personer i kommunal sektor etter funksjon, hele landet.' }),
    years,
    functions: Object.values(fn),
  });
}

// 6. Monthly salary for managers (and comparison groups) by sector, 2015+.
//    Månedslønn is SSB's full-time-equivalent monthly pay incl. irregular supplements and bonus.
const SALARY_OCCUPATIONS = ['0-9', '1', '1112', '1120', '1211', '1219', '1222', '1330', '1342', '1345', '2422'];
{
  const js = await query('11418', {
    MaaleMetode: ['02', '01', '11'],
    Yrke: SALARY_OCCUPATIONS,
    Sektor: ['6100', '6500', 'A+B+D+E'],
    Kjonn: ['0'],
    AvtaltVanlig: ['0'],
    ContentsCode: ['Manedslonn'],
    Tid: ['*'],
  });
  const years = Object.keys(js.dimension.Tid.category.index);
  const measure = { '02': 'mean', '01': 'median', '11': 'fte' };
  const out = {};
  for (const r of rows(js)) {
    const key = `${r.Yrke}|${r.Sektor}`;
    const o = (out[key] ??= {
      occupation: r.Yrke,
      occupationLabel: label(js, 'Yrke', r.Yrke),
      sector: r.Sektor,
      sectorLabel: label(js, 'Sektor', r.Sektor),
      mean: {},
      median: {},
      fte: {},
    });
    o[measure[r.MaaleMetode]][r.Tid] = r.value;
  }
  await save('salaries.json', {
    meta: meta(js, {
      note: 'Månedslønn (kr), heltidsekvivalenter, begge kjønn, alle ansatte. Inkluderer uregelmessige tillegg og bonus, ikke overtid.',
    }),
    years,
    series: Object.values(out),
  });
}

// 7. Consumer price index, annual average, to show pay in real terms.
{
  const years = Array.from({ length: 11 }, (_, i) => String(2015 + i));
  const js = await query('14711', { ContentsCode: ['KpiAar'], Tid: years });
  const values = Object.fromEntries(rows(js).map((r) => [r.Tid, r.value]));
  await save('cpi.json', { meta: meta(js, { note: 'Konsumprisindeks, årsgjennomsnitt (2025 = 100).' }), years, values });
}

// 8. FTEs in specialist health care (the health trusts) by occupation, whole country and health regions.
//    2015+ only: the occupation grouping is not comparable before that ("Annet" shrinks sharply).
{
  const years = Array.from({ length: 11 }, (_, i) => String(2015 + i));
  const js = await query('13953', {
    HelseReg: ['H00', 'H03', 'H04', 'H05', 'H12'],
    HelseTjenomr: ['TOT'],
    Yrke: ['*'],
    ContentsCode: ['Arsverk'],
    Tid: years,
  });
  const out = {};
  for (const r of rows(js)) {
    const key = `${r.HelseReg}|${r.Yrke}`;
    (out[key] ??= {
      region: r.HelseReg,
      regionLabel: label(js, 'HelseReg', r.HelseReg),
      code: r.Yrke,
      label: label(js, 'Yrke', r.Yrke).trim(),
      values: {},
    }).values[r.Tid] = r.value;
  }
  await save('health-staff.json', {
    meta: meta(js, {
      note: 'Avtalte årsverk i spesialisthelsetjenesten etter yrke. Sykehusapotekene er med fra og med siste publisering.',
    }),
    years,
    series: Object.values(out),
  });
}

console.log('SSB data done.');
