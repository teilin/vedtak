import { useState } from 'react';
import type { SiteData } from '../data';
import { growth, num, signed, signedPct } from '../format';
import { Comment, Honest, SectionHead, Src, StatTile } from './bits';

interface Row {
  code: string;
  label: string;
  a: number;
  b: number;
  d: number;
}

const HIGHLIGHT = '2422';
const POLICE = '3355';

function Bars({ rows }: { rows: Row[] }) {
  const [hover, setHover] = useState<string | null>(null);
  const maxUp = Math.max(0, ...rows.map((r) => r.d));
  const maxDown = Math.max(0, ...rows.map((r) => -r.d));
  // Leave room for value labels on both sides; zero sits where the data needs it.
  const scale = 76 / (maxUp + maxDown);
  const zero = 12 + maxDown * scale;
  return (
    <div className="bars" role="list">
      {rows.map((r) => {
        const w = Math.abs(r.d) * scale;
        return (
          <div
            key={r.code}
            role="listitem"
            className={`bar-row ${r.code === HIGHLIGHT ? 'is-hl' : ''} ${hover === r.code ? 'is-hover' : ''}`}
            onMouseEnter={() => setHover(r.code)}
            onMouseLeave={() => setHover(null)}
            title={`${r.label}: ${num(r.a)} → ${num(r.b)} (${signed(r.d)}, ${signedPct(growth(r.a, r.b))})`}
          >
            <div className="bar-label">{r.label}</div>
            <div className="bar-track">
              <div className="bar-zero" style={{ left: `${zero}%` }} />
              <div
                className={`bar ${r.d >= 0 ? 'bar-up' : 'bar-down'}`}
                style={r.d >= 0 ? { left: `${zero}%`, width: `${w}%` } : { right: `${100 - zero}%`, width: `${w}%` }}
              />
              <span className="bar-value" style={r.d >= 0 ? { left: `calc(${zero + w}% + 6px)` } : { right: `calc(${100 - zero + w}% + 6px)` }}>
                {signed(r.d)}
              </span>
            </div>
            {hover === r.code && (
              <div className="bar-tip">
                {num(r.a)} → {num(r.b)} ({signedPct(growth(r.a, r.b))})
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function Occupations({ data }: { data: SiteData }) {
  const { occupations } = data;
  const ys = occupations.years;
  const y0 = ys[0];
  const y1 = ys[ys.length - 1];

  const rows: Row[] = occupations.occupations
    // 4-digit civilian occupations only. Military ranks (codes starting with 0) jump between years, so they are left out.
    .filter((o) => /^[1-9]\d{3}$/.test(o.code))
    .map((o) => ({ code: o.code, label: o.label, a: o.values[y0] ?? 0, b: o.values[y1] ?? 0, d: 0 }))
    .filter((r) => r.a > 0 && r.b > 0)
    .map((r) => ({ ...r, d: r.b - r.a }));

  const up = [...rows].sort((a, b) => b.d - a.d).slice(0, 8);
  const down = [...rows].sort((a, b) => a.d - b.d).slice(0, 5).reverse();
  const shown = [...up, ...down];

  const total = occupations.occupations.find((o) => o.code === '0-9')!;
  const hl = rows.find((r) => r.code === HIGHLIGHT)!;
  const police = rows.find((r) => r.code === POLICE)!;

  return (
    <section id="yrker" className="section">
      <SectionHead
        no="4/5"
        title="Hvem er det egentlig som jobber i staten?"
        kicker={`Endring i antall ansatte per yrke i staten, ${y0}–${y1}. De åtte yrkene som vokste mest, og de fem som krympet mest.`}
      />
      <div className="stats">
        <StatTile value={signed(hl.d)} label={`«høyere saksbehandlere», ${signedPct(growth(hl.a, hl.b))}`} src={occupations.meta.url} />
        <StatTile value={signed(police.d)} label={`politibetjenter, ${signedPct(growth(police.a, police.b))}`} src={occupations.meta.url} />
        <StatTile
          value={num(total.values[y1] ?? 0)}
          label={`ansatte i staten i alt (${y1}), uten helseforetakene`}
          src={occupations.meta.url}
        />
      </div>

      <figure className="chart">
        <div className="chart-tools">
          <span className="chart-ylabel">Endring i antall ansatte</span>
          <span className="legend">
            <span className="swatch sw-up" /> Vokste <span className="swatch sw-down" /> Krympet
          </span>
        </div>
        <Bars rows={shown} />
        <figcaption>
          Antall ansatte i staten, årsgjennomsnitt, etter yrke (4-siffernivå). Forsvarets grader er utelatt fordi tallene
          hopper mye mellom år. <Src href={occupations.meta.url}>SSB tabell 13050</Src>
        </figcaption>
      </figure>

      <Comment>
        Det yrket som har vokst mest i staten, heter «høyere saksbehandlere». Samtidig er det blitt færre
        kontormedarbeidere og færre saksbehandlere innen sosiale ytelser. Enten har staten fått mye mer å behandle, eller
        så har mange fått en høyere tittel. Begge deler krever trolig et skjema.
      </Comment>

      <Honest>
        Tallene gjelder statlige virksomheter (departementer, direktorater, Nav, politi, universiteter osv.), men ikke
        sykehusene. Yrkeskodene settes av arbeidsgiver. Noe av endringen kan derfor være at samme person har fått ny
        kode, ikke at det er kommet en ny person. Politiet og IKT-yrkene har også vokst, og det er det vanskelig å kalle
        byråkrati.
      </Honest>
    </section>
  );
}
