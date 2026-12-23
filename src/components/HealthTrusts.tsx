import { useState } from 'react';
import type { DirectorRow, SiteData } from '../data';
import { growth, num, signedPct } from '../format';
import { Comment, Honest, SectionHead, Src, StatTile } from './bits';

/** Horizontal bars for a ranked list. One colour; the highlighted row gets a ring. */
function RankBars({
  rows,
  format,
  highlight,
}: {
  rows: { key: string; label: string; value: number; tip?: string }[];
  format: (n: number) => string;
  highlight?: (key: string) => boolean;
}) {
  const max = Math.max(...rows.map((r) => Math.abs(r.value)));
  const min = Math.min(0, ...rows.map((r) => r.value));
  // Zero sits where negative values need it; leave room for labels.
  const span = max - min || 1;
  const zero = 4 + (-min / span) * 70;
  return (
    <div className="bars">
      {rows.map((r) => {
        const w = (Math.abs(r.value) / span) * 70;
        const up = r.value >= 0;
        return (
          <div key={r.key} className={`bar-row ${highlight?.(r.key) ? 'is-hl' : ''}`} title={r.tip ?? `${r.label}: ${format(r.value)}`}>
            <div className="bar-label">{r.label}</div>
            <div className="bar-track">
              {min < 0 && <div className="bar-zero" style={{ left: `${zero}%` }} />}
              <div
                className={`bar ${up ? 'bar-up' : 'bar-down'}`}
                style={up ? { left: `${zero}%`, width: `${w}%` } : { right: `${100 - zero}%`, width: `${w}%` }}
              />
              <span className="bar-value" style={{ left: `calc(${up ? zero + w : zero}% + 6px)` }}>
                {format(r.value)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const oneIn = (d: DirectorRow) => d.employees / d.directors;

export function HealthTrusts({ data }: { data: SiteData }) {
  const { healthStaff: hs, healthLeaders: hl } = data;
  const [showAll, setShowAll] = useState(false);

  // ---- «direktør» in the job title (Stortinget question 121) ----
  const { central, trusts } = hl.directors;
  const sum = (rows: DirectorRow[], k: keyof DirectorRow) => rows.reduce((s, r) => s + (r[k] as number), 0);
  const allRows = [...central, ...trusts];
  const totalDirectors = sum(allRows, 'directors');
  const totalCost = sum(allRows, 'cost');
  const hod = central.find((r) => r.name === 'Helse- og omsorgsdepartementet')!;
  // Helse Nord reported FTEs with decimals and different wage totals, so it is left out of this comparison.
  const hospitals = trusts
    .filter((r) => r.type === 'HF' && r.employees > 1500 && r.region !== 'Nord')
    .sort((a, b) => oneIn(b) - oneIn(a));
  const density = [...allRows].sort((a, b) => oneIn(a) - oneIn(b));
  const shownDensity = showAll ? density : density.slice(0, 12);

  // ---- SSB 13953: FTEs by occupation, whole country ----
  const y0 = hs.years[0];
  const y1 = hs.years[hs.years.length - 1];
  const nat = (code: string) => hs.series.find((s) => s.region === 'H00' && s.code === code)!.values as Record<string, number>;
  const leaders = (y: string) => nat('20a')[y] + nat('20b')[y];
  const total = nat('TOT');
  const groups = [
    { key: 'ikt', label: 'IKT-rådgivere og -teknikere', a: nat('23')[y0], b: nat('23')[y1] },
    { key: 'psy', label: 'Psykologer', a: nat('07')[y0], b: nat('07')[y1] },
    { key: 'lege', label: 'Legespesialister', a: nat('05')[y0], b: nat('05')[y1] },
    { key: 'ing', label: 'Ingeniører og realister', a: nat('21')[y0], b: nat('21')[y1] },
    { key: 'tot', label: 'Alle årsverk', a: total[y0], b: total[y1] },
    { key: 'led', label: 'Ledere', a: leaders(y0), b: leaders(y1) },
    { key: 'oko', label: 'Økonomi og administrasjon', a: nat('22')[y0], b: nat('22')[y1] },
    { key: 'spl', label: 'Sykepleiere og spesialsykepleiere', a: nat('01')[y0] + nat('02')[y0], b: nat('01')[y1] + nat('02')[y1] },
    { key: 'kontor', label: 'Kontoryrker', a: nat('25')[y0], b: nat('25')[y1] },
  ];

  // ---- pay ----
  const ceo = hl.ceo;
  const comms = [...hl.comms.rows].sort((a, b) => b.total - a.total);
  const commsAvg = comms.reduce((s, r) => s + r.total, 0) / comms.length;

  return (
    <section id="helse" className="section">
      <SectionHead
        no="6/7"
        title="Helseforetakene"
        kicker="Sykehusledelse har vært en gjenganger i nyhetene: direktørtitler, lederlønn og administrasjon. Her er tallene bak overskriftene."
      />

      <h3 className="sub-head">«641 direktører»</h3>
      <p className="prose">
        Høsten 2025 ba Stortinget om å få vite hvor mange ansatte som har «direktør» i stillingstittelen i helseforetakene og i
        den sentrale helseforvaltningen. Svaret ga et tall som gikk rett i avisene. <Src href={hl.directors.url}>{hl.directors.question}</Src>
      </p>
      <div className="stats">
        <StatTile value={num(totalDirectors)} label="ansatte med «direktør» i tittelen" src={hl.directors.url} />
        <StatTile value={`${(totalCost / 1e9).toLocaleString('nb-NO', { maximumFractionDigits: 2 })} mrd. kr`} label="i samlet lønn og godtgjørelse til dem" src={hl.directors.url} />
        <StatTile
          value={num(sum(central, 'directors'))}
          label={`av dem jobber i departementet og etatene under, som har ${num(sum(central, 'employees'))} ansatte til sammen`}
          src={hl.directors.url}
        />
        <StatTile
          value={`1 av ${num(oneIn(hod))}`}
          label={`ansatte i Helse- og omsorgsdepartementet har «direktør» i tittelen (${hod.directors} av ${hod.employees})`}
          src={hl.directors.url}
        />
      </div>

      <figure className="chart">
        <div className="chart-tools">
          <span className="chart-ylabel">Andel ansatte med «direktør» i tittelen. Høyest øverst.</span>
          <button className="link-btn" onClick={() => setShowAll((v) => !v)}>
            {showAll ? 'Vis topp 12' : `Vis alle ${density.length}`}
          </button>
        </div>
        <RankBars
          rows={shownDensity.map((r) => ({
            key: r.name,
            label: r.name,
            value: (r.directors / r.employees) * 100,
            tip: `${r.name}: ${num(r.directors)} med «direktør» i tittelen av ${num(r.employees)} ansatte`,
          }))}
          format={(n) => `${n.toLocaleString('nb-NO', { maximumFractionDigits: n < 1 ? 2 : 1 })} % (1 av ${num(100 / n)})`}
          highlight={(k) => k === hod.name}
        />
        <figcaption>
          Andel av de ansatte som har «direktør» i stillingstittelen, 2025. Helse Nord har oppgitt årsverk med desimaler.{' '}
          <Src href={hl.directors.url}>Svar på spørsmål 121</Src>
        </figcaption>
      </figure>

      <Comment>
        De store sykehusene ligger nederst på lista. Ved {hospitals[0].name} går det{' '}
        {num(oneIn(hospitals[0]))} ansatte på hver direktør. Lenger opp i systemet blir lufta tynnere og titlene flere. I
        departementet som styrer det hele, har hver fjerde ansatt direktør i tittelen.
      </Comment>

      <blockquote className="official-quote">
        «{hl.directors.quote}»
        <cite>
          Helse- og omsorgsministeren, svar til Stortinget 28. oktober 2025 <Src href={hl.directors.answerUrl}>Dokument 15:1</Src>
        </cite>
      </blockquote>
      <Comment>Departementet ville ha færre direktører. Det ble forhandlet. Direktørene vant.</Comment>

      <h3 className="sub-head">Flere ledere enn før? Omtrent like mange som før.</h3>
      <p className="prose">
        SSB teller årsverk i spesialisthelsetjenesten etter yrke. Fra {y0} til {y1} økte antallet lederårsverk fra{' '}
        {num(leaders(y0))} til {num(leaders(y1))} ({signedPct(growth(leaders(y0), leaders(y1)))}). Alle årsverk økte med{' '}
        {signedPct(growth(total[y0], total[y1]))}. Det går fortsatt omtrent {num(total[y1] / leaders(y1))} årsverk på hver
        leder, som i {y0}. <Src href={hs.meta.url}>SSB tabell 13953</Src>
      </p>
      <figure className="chart">
        <div className="chart-tools">
          <span className="chart-ylabel">
            Endring i årsverk, {y0}–{y1}
          </span>
        </div>
        <RankBars
          rows={[...groups].sort((x, y) => growth(y.a, y.b) - growth(x.a, x.b)).map((g) => ({
            key: g.key,
            label: g.label,
            value: growth(g.a, g.b),
            tip: `${g.label}: ${num(g.a)} → ${num(g.b)} årsverk`,
          }))}
          format={(n) => signedPct(n)}
          highlight={(k) => k === 'led'}
        />
        <figcaption>
          Avtalte årsverk i spesialisthelsetjenesten, hele landet. «Ledere» er SSBs grupper «Ledere av helse-, omsorgs- og
          sosialtjenester» og «Andre ledere». <Src href={hs.meta.url}>SSB tabell 13953</Src>
        </figcaption>
      </figure>
      <Comment>
        Det som virkelig har vokst, er IKT: fra {num(nat('23')[y0])} til {num(nat('23')[y1])} årsverk. Kontorfolkene er blitt
        færre. Noen må tross alt drifte systemene som skulle erstatte dem.
      </Comment>

      <h3 className="sub-head">Administrasjonen, region for region</h3>
      <p className="prose">
        I januar 2026 ba en stortingsrepresentant om utviklingen i administrativt ansatte 2021–2025. De fire regionene svarte, med fire
        ulike måter å telle på. <Src href={hl.admin.url}>{hl.admin.question}</Src>
      </p>
      <div className="region-cards">
        {hl.admin.regions.map((r) => (
          <div key={r.region} className="region-card">
            <div className="trivia-label">Helse {r.region}</div>
            <p>{r.text}</p>
          </div>
        ))}
      </div>
      <p className="prose">
        Svaret til Stortinget inneholder også denne setningen: <q>{hl.admin.typo}</q> <Src href={hl.admin.url}>Dokument 15:7, svar på spørsmål 911</Src>
      </p>
      <Comment>Vi har lest den mange ganger. Den stemmer, hver gang.</Comment>
      <p className="prose">
        {hl.efficiency.text} <Src href={hl.efficiency.url}>Dokument 15:7</Src>
      </p>

      <h3 className="sub-head">Lønn: direktørene</h3>
      <div className="table-wrap">
        <table className="sls-table">
          <thead>
            <tr>
              <th>Administrerende direktør</th>
              <th>Fastlønn 2024</th>
              <th>Fastlønn 2025</th>
              <th>Økning</th>
            </tr>
          </thead>
          <tbody>
            {ceo.rhf.map((r) => (
              <tr key={r.name}>
                <td>{r.name}</td>
                <td>{num(r.y2024)} kr</td>
                <td>{r.y2025 ? `${num(r.y2025)} kr` : 'ikke oppgitt*'}</td>
                <td>{r.growth != null ? `${r.growth.toLocaleString('nb-NO')} %` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="table-note">
        * {ceo.rhf.find((r) => r.note)?.note} {ceo.note} <Src href={ceo.url}>{ceo.source}</Src>
      </p>
      <p className="prose">
        {ceo.benchmark.text} <Src href={ceo.benchmark.url}>{ceo.benchmark.source}</Src>
      </p>
      <Comment>
        Lederlønn settes ut fra hva legene tjener. Legelønn forhandles av helseforetakene. Lederne i helseforetakene er altså med
        på å bestemme hva lederlønnen skal måles mot. Sirkelen er sluttet, og alt er etter boka.
      </Comment>

      <h3 className="sub-head">Lønn: kommunikasjonsdirektørene</h3>
      <p className="prose">
        Alle {comms.length} som leder kommunikasjonen i et regionalt eller lokalt helseforetak, hadde over{' '}
        {num(Math.floor(comms[comms.length - 1].total / 100000) * 100000)} kr i samlet godtgjørelse i {hl.comms.year}. Snittet
        var {num(commsAvg)} kr. <Src href={hl.comms.url}>{hl.comms.question}</Src>
      </p>
      <figure className="chart">
        <RankBars
          rows={comms.map((r) => ({ key: r.name, label: r.name, value: r.total }))}
          format={(n) => `${num(n)} kr`}
        />
        <figcaption>
          {hl.comms.note} <Src href={hl.comms.url}>Svar på spørsmål 124</Src>
        </figcaption>
      </figure>
      <Comment>Det koster å forklare et sykehusbudsjett. Det koster enda mer å forklare hvorfor det koster.</Comment>

      <Honest>
        «Direktør» i tittelen betyr ikke alltid personalansvar. I staten finnes det for eksempel fagdirektører uten
        lederansvar, og noen beholder tittelen etter en omorganisering. Departementsråd og ekspedisjonssjef er ikke med i tallet,
        selv om de er departementets øverste ledere. Regionene teller administrasjon ulikt, så tallene kan ikke legges sammen. I
        SSBs tall regnes mye av det som høres administrativt ut (kjøkken, renhold, IKT, kontor) som støtte til pasientbehandlingen.
        Ingen personer er nevnt ved navn her: det er systemet vi ser på.
      </Honest>
    </section>
  );
}
