import type { SalarySeries, SiteData } from '../data';
import { growth, num, signed, signedPct } from '../format';
import { Comment, Honest, SectionHead, Src, StatTile } from './bits';
import { LineChart, type Line } from './LineChart';

const STATE = '6100';
const MUNI = '6500';

/** Manager groups in the state (SSB 13050). STYRK groups say WHAT a manager leads, not how senior they are. */
const GROUPS = [
  { key: 'top', label: 'Toppledere og administrerende direktører', codes: ['1112', '1120'] },
  { key: 'adm', label: 'Administrative ledere (økonomi, personal, IKT, informasjon og andre administrative ledere)', codes: ['12', '1330'] },
  { key: 'svc', label: 'Ledere av tjenester (skoler, helse, omsorg, produksjon …)', codes: ['131', '132', '134', '14'] },
];

export function Leaders({ data }: { data: SiteData }) {
  const { occupations, salaries, cpi, sls } = data;

  // ---- headcount by manager group, 2016 -> 2025 ----
  const oy0 = occupations.years[0];
  const oy1 = occupations.years[occupations.years.length - 1];
  const occ = (code: string, y: string) => occupations.occupations.find((o) => o.code === code)?.values[y] ?? 0;
  const groups = GROUPS.map((g) => {
    const a = g.codes.reduce((s, c) => s + occ(c, oy0), 0);
    const b = g.codes.reduce((s, c) => s + occ(c, oy1), 0);
    return { ...g, a, b };
  });
  const maxCount = Math.max(...groups.flatMap((g) => [g.a, g.b]));
  const allState = { a: occ('0-9', oy0), b: occ('0-9', oy1) };

  // ---- salaries (SSB 11418) ----
  const sy = salaries.years;
  const y0 = sy[0];
  const y1 = sy[sy.length - 1];
  const sal = (occupation: string, sector: string): SalarySeries => {
    const s = salaries.series.find((x) => x.occupation === occupation && x.sector === sector);
    if (!s) throw new Error(`Mangler lønnsserie ${occupation}/${sector}`);
    return s;
  };
  const topState = sal('1112', STATE).mean as Record<string, number>;
  const topMuni = sal('1112', MUNI).mean as Record<string, number>;
  const allStatePay = sal('0-9', STATE).mean as Record<string, number>;
  const cpiV = cpi.values as Record<string, number>;
  const slsBy = Object.fromEntries(sls.years.map((r) => [String(r.year), r]));

  const idx = (v: Record<string, number>) => sy.map((y) => (v[y] / v[y0]) * 100);
  const lines: Line[] = [
    { key: 'top', label: 'Toppledere, staten', values: idx(topState), role: 'focus' },
    { key: 'all', label: 'Alle ansatte, staten', values: idx(allStatePay), role: 'ref' },
    { key: 'muni', label: 'Toppledere, kommunene', values: idx(topMuni), role: 'muted' },
    { key: 'sls', label: 'Lederlønnssystemet', values: sy.map((y) => (slsBy[y].average / slsBy[y0].average) * 100), role: 'muted' },
    { key: 'cpi', label: 'Prisene (KPI)', values: idx(cpiV), role: 'muted' },
  ];
  const fmt1 = (n: number) => n.toLocaleString('nb-NO', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const real = (v: Record<string, number>) => ((v[y1] / v[y0]) / (cpiV[y1] / cpiV[y0]) - 1) * 100;

  const first = sls.years[0];
  const last = sls.years[sls.years.length - 1];
  const ff = Object.fromEntries(sls.frontfag.map((f) => [f.year, f.growth]));
  const notes = sls.years.filter((r) => r.note);

  return (
    <section id="ledere" className="section">
      <SectionHead
        no="5/6"
        title="Lederne"
        kicker="Hvor mange ledere har staten, og hva tjener de? Fra direktøren som leder direktoratet til lederen som leder lederne."
      />

      <h3 className="sub-head">Antall ledere i staten, {oy0} og {oy1}</h3>
      <figure className="chart">
        <div className="chart-tools">
          <span className="chart-ylabel">Antall ansatte</span>
          <span className="legend">
            <span className="swatch sw-focus" /> {oy1} <span className="swatch sw-outline" /> {oy0}
          </span>
        </div>
        <div className="dumbbells">
          {groups.map((g) => (
            <div key={g.key} className="db-row" title={`${g.label}: ${num(g.a)} → ${num(g.b)}`}>
              <div className="db-label">{g.label}</div>
              <div className="db-track">
                <div className="db-prev" style={{ width: `calc(var(--db-scale) * ${g.a / maxCount})` }} />
                <div className="db-now" style={{ width: `calc(var(--db-scale) * ${g.b / maxCount})` }} />
                <span className="db-value" style={{ left: `calc(var(--db-scale) * ${Math.max(g.a, g.b) / maxCount} + 8px)` }}>
                  {num(g.a)} → <strong>{num(g.b)}</strong> ({signedPct(growth(g.a, g.b))})
                </span>
              </div>
            </div>
          ))}
        </div>
        <figcaption>
          Antall ansatte i staten etter yrke, årsgjennomsnitt. Til sammenligning: alle ansatte i staten{' '}
          {signedPct(growth(allState.a, allState.b))}. Grupperingen er vår, basert på SSBs yrkeskoder (STYRK).{' '}
          <Src href={occupations.meta.url}>SSB tabell 13050</Src>
        </figcaption>
      </figure>

      <Comment>
        Toppen er blitt smalere og midten bredere. Staten har fått færre direktører og flere som leder dem som rapporterer
        til direktøren. Organisasjonskartet er ikke en pyramide lenger. Det er en rombe.
      </Comment>

      <h3 className="sub-head">Lønn, {y0}–{y1}</h3>
      <div className="stats">
        <StatTile value={`${num(topState[y1])} kr`} label={`månedslønn for toppledere i staten (${y1})`} src={salaries.meta.url} />
        <StatTile
          value={`${signed(topState[y1] - topState[y0])} kr`}
          label={`mer i måneden for toppledere siden ${y0}. Alle ansatte i staten: ${signed(allStatePay[y1] - allStatePay[y0])} kr`}
          src={salaries.meta.url}
        />
        <StatTile
          value={`${signedPct(growth(topState[y0], topState[y1]))}`}
          label={`lønnsvekst for toppledere i staten. Alle ansatte i staten: ${signedPct(growth(allStatePay[y0], allStatePay[y1]))}`}
          src={salaries.meta.url}
        />
        <StatTile
          value={signedPct(real(topState))}
          label={`reell lønnsvekst for toppledere etter prisvekst (${signedPct(growth(cpiV[y0], cpiV[y1]))}). Alle ansatte: ${signedPct(real(allStatePay))}`}
          src={cpi.meta.url}
        />
      </div>

      <LineChart
        x={sy}
        lines={lines}
        format={fmt1}
        baseline={100}
        yLabel={`Indeks, ${y0} = 100`}
        caption={`Gjennomsnittlig månedslønn (SSB tabell 11418, yrke 1112 «Toppledere i offentlig administrasjon»), gjennomsnittslønn i statens lederlønnssystem per 31.12 (regjeringen.no) og konsumprisindeksen (SSB tabell 14711). ${y0} = 100.`}
      />

      <Comment>
        I prosent har topplederne i staten fått litt mindre lønnsvekst enn de ansatte. I kroner har de fått mer enn dobbelt
        så mye. Begge deler er sant, og hvilken av dem som står i pressemeldingen, avhenger av hvem som skriver den.
      </Comment>

      <h3 className="sub-head">Statens lederlønnssystem: de rundt {last.positions} øverste</h3>
      <p className="prose">
        Departementsråder, ekspedisjonssjefer, direktører for store etater, statsforvaltere og politimestere har sin egen
        lønnsordning. I {last.year} var gjennomsnittslønnen <strong>{num(last.average)} kr</strong> i året, mot{' '}
        {num(first.average)} kr i {first.year} ({signedPct(growth(first.average, last.average))}). Antallet stillinger gikk
        ned fra {first.positions} til {last.positions}. <Src href={sls.meta.url}>Regjeringen.no</Src>
      </p>
      <div className="table-wrap">
        <table className="sls-table">
          <thead>
            <tr>
              <th>År</th>
              <th>Stillinger</th>
              <th>Snittlønn per 31.12</th>
              <th>Vekst</th>
              <th>Frontfaget</th>
              <th>Kilde</th>
            </tr>
          </thead>
          <tbody>
            {sls.years.map((r) => (
              <tr key={r.year}>
                <td>
                  {r.year}
                  {r.note && <sup>{notes.indexOf(r) + 1}</sup>}
                </td>
                <td>{r.positions}</td>
                <td>{num(r.average)} kr</td>
                <td>{fmt1(r.growth)} %</td>
                <td>{ff[r.year] != null ? `${fmt1(ff[r.year])} %` : ''}</td>
                <td>
                  <a href={r.url} target="_blank" rel="noreferrer">
                    side
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ol className="footnotes">
        {notes.map((r) => (
          <li key={r.year}>
            {r.year}: {r.note}
          </li>
        ))}
      </ol>
      <p className="prose">
        {sls.abolition.text} <Src href={sls.abolition.url}>Regjeringen.no</Src>
      </p>
      <Comment>
        Regjeringen ville avvikle ordningen i 2022. Den lever fortsatt. Poteten ønsker velkommen i klubben for løsninger
        som skulle vært midlertidige.
      </Comment>

      <Honest>
        SSB grupperer yrker etter hva folk gjør, ikke etter stillingstittel. Det finnes ingen åpen statistikk over hvor mange
        direktører, underdirektører og avdelingsdirektører staten har, eller hva de tjener: stillingskodene (1059
        underdirektør, 1060 avdelingsdirektør osv.) publiseres ikke samlet. Yrkeskoden settes av arbeidsgiveren.
        Månedslønn hos SSB omfatter bonus og uregelmessige tillegg, mens lederlønnssystemet oppgir avtalt årslønn, så de to
        kan ikke sammenlignes direkte.
      </Honest>
    </section>
  );
}
