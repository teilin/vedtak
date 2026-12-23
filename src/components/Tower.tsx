import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { SiteData } from '../data';
import { growth, num } from '../format';
import { Honest, SectionHead, Src } from './bits';

const LAWS_PER_BOOK = 100;
const REGS_PER_BINDER = 500;
const GROUND = 600;
const PLANK = 548;
const BOOK_H = 12;
const BINDER_H = 10;

interface Step {
  year: string;
  laws: number | null;
  regulations: number | null;
  text: ReactNode;
}

function TowerSvg({ step }: { step: Step }) {
  const books = step.laws ? Math.round(step.laws / LAWS_PER_BOOK) : 0;
  const binders = step.regulations ? Math.round(step.regulations / REGS_PER_BINDER) : 0;
  const lawTop = PLANK - books * BOOK_H;
  const top = lawTop - binders * BINDER_H;
  const sweat = binders >= 28;

  return (
    <svg viewBox="0 0 360 640" className="tower-svg" role="img" aria-label={`Regeltårnet i ${step.year}: ${step.laws ?? '?'} lover og ${step.regulations ?? '?'} forskrifter`}>
      <text x="16" y="44" className="tower-year">
        {step.year}
      </text>
      <text x="18" y="66" className="tower-legend">
        1 bok = {LAWS_PER_BOOK} lover · 1 perm = {REGS_PER_BINDER} forskrifter
      </text>

      {/* binders: regulations */}
      {Array.from({ length: binders }, (_, i) => {
        const y = lawTop - (i + 1) * BINDER_H;
        const w = 176 + ((i * 37) % 23);
        const x = 180 - w / 2 + (((i * 13) % 9) - 4);
        return (
          <g key={`b${i}`} className="binder" style={{ animationDelay: `${(i % 6) * 30}ms` }}>
            <rect x={x} y={y + 1} width={w} height={BINDER_H - 2} rx="2" />
            <rect x={x + w - 34} y={y + 3} width="22" height={BINDER_H - 6} rx="1" className="binder-label" />
            <circle cx={x + 14} cy={y + BINDER_H / 2} r="2.2" className="binder-ring" />
          </g>
        );
      })}

      {/* books: laws */}
      {Array.from({ length: books }, (_, i) => {
        const y = PLANK - (i + 1) * BOOK_H;
        const w = 214 - ((i * 11) % 18);
        return (
          <g key={`l${i}`} className="book">
            <rect x={180 - w / 2} y={y + 1} width={w} height={BOOK_H - 2} rx="2" />
            <line x1={180 - w / 2 + 10} x2={180 + w / 2 - 10} y1={y + BOOK_H / 2} y2={y + BOOK_H / 2} className="book-band" />
          </g>
        );
      })}

      {/* the potato */}
      <g className="potato" style={{ transform: `translateY(${top - 40}px)` }}>
        <path d="M150 22c-6-14 10-24 30-22 24 2 36 12 34 24-2 13-20 18-38 16-14-1-22-6-26-18z" className="potato-body" />
        <circle cx="168" cy="14" r="1.6" className="potato-eye" />
        <circle cx="190" cy="22" r="1.6" className="potato-eye" />
        <circle cx="178" cy="30" r="1.4" className="potato-eye" />
        <g transform="translate(218 2) rotate(8)">
          <rect width="118" height="30" rx="3" className="potato-tag" />
          <text x="59" y="13" textAnchor="middle" className="potato-tag-text">MIDLERTIDIG</text>
          <text x="59" y="24" textAnchor="middle" className="potato-tag-text small">SIDEN 1996</text>
        </g>
      </g>

      {/* plank and civil servants */}
      <rect x="60" y={PLANK} width="240" height="8" rx="2" className="plank" />
      {Array.from({ length: 6 }, (_, i) => {
        const cx = 85 + i * 38;
        return (
          <g key={`p${i}`} className={`servant ${sweat ? 'strain' : ''}`} style={{ animationDelay: `${i * 120}ms` }}>
            <line x1={cx - 8} y1={PLANK + 8} x2={cx - 5} y2={GROUND - 34} />
            <line x1={cx + 8} y1={PLANK + 8} x2={cx + 5} y2={GROUND - 34} />
            <circle cx={cx} cy={GROUND - 40} r="7" className="head" />
            <rect x={cx - 7} y={GROUND - 32} width="14" height="20" rx="3" className="body" />
            <line x1={cx - 4} y1={GROUND - 12} x2={cx - 6} y2={GROUND} />
            <line x1={cx + 4} y1={GROUND - 12} x2={cx + 6} y2={GROUND} />
            <rect x={cx + 7} y={GROUND - 14} width="10" height="8" rx="1" className="briefcase" />
          </g>
        );
      })}
      <line x1="20" x2="340" y1={GROUND} y2={GROUND} className="ground" />
    </svg>
  );
}

export function Tower({ data }: { data: SiteData }) {
  const { lovdata } = data;
  const pts = lovdata.history.points;
  const first = pts[0];
  const last = pts[pts.length - 1];
  const src = (p: (typeof pts)[number]) => p.url ?? '';
  // Intermediate years come from Lovdata's annual reports, but we have not linked the exact report yet.
  const MissingSrc = ({ year }: { year: number }) => (
    <span className="src src-missing" title="Tallet er fra Lovdatas årsmelding, men lenken er ikke lagt inn ennå">
      Lovdata, årsmelding {year} (lenke mangler)
    </span>
  );

  const steps: Step[] = [
    {
      year: String(first.year),
      laws: first.laws,
      regulations: first.regulations,
      text: (
        <>
          <p>
            I {first.year} hadde Norge rundt <strong>{num(first.laws)} lover</strong> og om lag{' '}
            <strong>{num(first.regulations)} forskrifter</strong>, lokale forskrifter medregnet.{' '}
            <Src href={src(first)}>Lovdata, årsmelding {first.year}</Src>
          </p>
          <p>Poteten på toppen har vært midlertidig i fem år. Det er ingen grunn til uro.</p>
        </>
      ),
    },
    ...pts.slice(1, -1).map((p) => ({
      year: String(p.year),
      laws: p.laws,
      regulations: p.regulations,
      text:
        p.year === 2011 ? (
          <>
            <p>
              {p.year}: ca. {num(p.laws)} lover og {num(p.regulations)} forskrifter.{' '}
              <MissingSrc year={p.year} />
            </p>
            <p>
              Antallet lover gikk <em>ned</em> siden 2009. Det kan være rydding. Det kan også være at noen talte
              annerledes. Lovdata skriver selv at definisjonene kan variere mellom år.
            </p>
          </>
        ) : (
          <p>
            {p.year}: ca. {num(p.laws)} lover og {num(p.regulations)} forskrifter. Tårnet står. De ansatte står.
            Poteten står. <MissingSrc year={p.year} />
          </p>
        ),
    })),
    {
      year: String(last.year),
      laws: last.laws,
      regulations: last.regulations,
      text: (
        <>
          <p>
            {last.year}: litt under <strong>800 lover</strong> og rundt{' '}
            <strong>{num(last.regulations)} forskrifter</strong>.{' '}
            <Src href={src(last)}>Lovdata, årsmelding {last.year}</Src>
          </p>
          <p>
            Antallet lover er omtrent som i {first.year}. Det er forskriftene som har vokst, med ca.{' '}
            {Math.round(growth(first.regulations, last.regulations))} %. Det er der tårnet blir høyt.
          </p>
        </>
      ),
    },
    {
      year: 'I dag',
      laws: last.laws,
      regulations: last.regulations,
      text: (
        <>
          <p>
            Lovdatas egen database over gjeldende regler viser i dag <strong>{num(lovdata.laws.count)} lover</strong>{' '}
            og <strong>{num(lovdata.regulations.count)} sentrale forskrifter</strong>, pluss{' '}
            {num(lovdata.other.reduce((s, o) => s + o.count, 0))} delegeringer, instrukser og lignende.{' '}
            <Src href={lovdata.meta.url}>Lovdata, åpne data</Src>
          </p>
          <p>
            Her er lokale forskrifter ikke med, så tallet kan ikke sammenlignes med tårnet. Tårnet stopper derfor i{' '}
            {last.year}. Vi stopper også, et øyeblikk, av respekt.
          </p>
        </>
      ),
    },
  ];

  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section id="taarnet" className="section">
      <SectionHead
        no="1/6"
        title="Regeltårnet"
        kicker="Lover nederst, forskrifter oppå, offentlig ansatte under. Bla for å se årene gå."
      />
      <div className="scrolly">
        <div className="scrolly-graphic">
          <TowerSvg step={steps[active]} />
        </div>
        <div className="scrolly-steps">
          {steps.map((s, i) => (
            <div
              key={s.year}
              data-i={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              className={`step ${i === active ? 'is-active' : ''}`}
            >
              <div className="step-year">{s.year}</div>
              {s.text}
            </div>
          ))}
        </div>
      </div>
      <Honest title="Hvorfor ingen graf over regler etter vedtaksår?">
        Fordi den ville lyve. Regler som er opphevet, forsvinner fra databasen. Teller du dagens regler etter året de
        ble vedtatt, ser det ut som en eksplosjon, selv om det bare er de gamle som er borte.{' '}
        <Src href="https://www.faktisk.no/faktasjekk/misvisende-om-regeleksplosjon/125998">Faktisk.no</Src> Tallene i
        tårnet er avrundet og hentet fra Lovdatas årsmeldinger.
      </Honest>
    </section>
  );
}
