import { series, type SiteData } from '../data';
import { growth, num, signedPct } from '../format';
import { Comment, Honest, SectionHead, Src, StatTile } from './bits';
import { LineChart, type Line } from './LineChart';

export function Headcount({ data }: { data: SiteData }) {
  const { sectors, population } = data;
  const years = sectors.years;
  const y0 = years[0];
  const y1 = years[years.length - 1];
  // Employment is counted in Q4. The nearest population count is 1 January the following year.
  const popAt = (y: string) => population.values[String(+y + 1)] as number;

  const S = (code: string) => series(sectors.series, code).values as Record<string, number>;
  const state = S('6100');
  const muni = S('6500.6');
  const county = S('6500.7');
  const priv = S('A+B+D+E.0-1+9');
  const pub = (y: string) => state[y] + muni[y] + county[y];

  const idx = (v: Record<string, number> | ((y: string) => number)) =>
    years.map((y) => {
      const f = typeof v === 'function' ? v : (k: string) => v[k];
      return (f(y) / f(y0)) * 100;
    });

  const lines: Line[] = [
    { key: 'state', label: 'Staten', values: idx(state), role: 'focus' },
    { key: 'muni', label: 'Kommunene', values: idx(muni), role: 'muted' },
    { key: 'county', label: 'Fylkene', values: idx(county), role: 'muted' },
    { key: 'priv', label: 'Privat sektor', values: idx(priv), role: 'muted' },
    { key: 'pop', label: 'Befolkningen', values: idx(popAt), role: 'ref' },
  ];

  const per1000 = (y: string) => (pub(y) / popAt(y)) * 1000;
  const extra = pub(y1) - pub(y0);
  const fmt = (n: number) => n.toLocaleString('nb-NO', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

  return (
    <section id="ansatte" className="section">
      <SectionHead
        no="3/7"
        title="De som holder tårnet"
        kicker={`Sysselsatte i staten, kommunene og fylkene, ${y0}–${y1}, sammenlignet med folketallet.`}
      />

      <div className="stats">
        <StatTile value={signedPct(growth(state[y0], state[y1]))} label={`flere ansatte i staten, ${y0}–${y1}`} src={sectors.meta.url} />
        <StatTile value={signedPct(growth(popAt(y0), popAt(y1)))} label="flere innbyggere i samme periode" src={population.meta.url} />
        <StatTile value={num(extra)} label="flere offentlig ansatte totalt (stat, kommune, fylke)" src={sectors.meta.url} />
        <StatTile value={`${fmt(per1000(y0))} → ${fmt(per1000(y1))}`} label="offentlig ansatte per 1 000 innbyggere" src={sectors.meta.url} />
      </div>

      <LineChart
        x={years}
        lines={lines}
        format={(n) => fmt(n)}
        baseline={100}
        yLabel={`Indeks, ${y0} = 100`}
        caption={`Sysselsatte personer etter arbeidssted, 4. kvartal (SSB tabell 13472), og befolkningen 1. januar året etter (SSB tabell 05803). ${y0} = 100.`}
      />

      <Comment>
        Staten har vokst {fmt(growth(state[y0], state[y1]) / growth(popAt(y0), popAt(y1)))} ganger så raskt som
        befolkningen. Kommunene, fylkene og privat sektor har vokst
        omtrent like mye som hverandre. Vi venter på en egen etat som skal finne ut hvorfor.
      </Comment>

      <Honest>
        «Staten» her er hele statsforvaltningen: sykehus, universiteter, politi, Forsvaret, Nav og departementene. De
        fleste er ikke byråkrater. Sykepleiere teller like mye som seniorrådgivere. Kommunene er i hovedsak skoler,
        barnehager og eldreomsorg. SSB har ikke sammenlignbare tall fra før {y0}.{' '}
        <Src href={sectors.meta.url}>SSB tabell 13472</Src> <Src href={population.meta.url}>SSB tabell 05803</Src>
      </Honest>
    </section>
  );
}
