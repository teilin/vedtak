import { useEffect, useRef, useState } from 'react';
import type { Rule, SiteData } from '../data';
import { longDate, num } from '../format';
import { Comment, SectionHead, Src, Stamp } from './bits';

const yearOf = (refid: string) => refid.match(/(\d{4})/)?.[1] ?? '';

function RuleDialog({ rule, onClose }: { rule: Rule | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (rule && !d.open) d.showModal();
    if (!rule && d.open) d.close();
  }, [rule]);

  return (
    <dialog
      ref={ref}
      className="rule-dialog"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {rule && (
        <article>
          <button className="dialog-close" onClick={onClose} aria-label="Lukk">
            ×
          </button>
          <div className="case-no">
            {rule.base === 'NL' ? 'Lov' : 'Forskrift'} · {rule.refid}
            {rule.paragraph ? ` ${rule.paragraph}` : ''}
          </div>
          <h3>{rule.title}</h3>
          <p className="rule-meta">
            {rule.ministry && <>Ansvarlig: {rule.ministry}. </>}
            {rule.inForceFrom && <>I kraft fra {longDate(rule.inForceFrom)}. </>}
            Fortsatt gjeldende ifølge Lovdata per {longDate(new Date().toISOString().slice(0, 10))}.
          </p>

          <h4>Fra regelteksten</h4>
          {rule.quotes.map((q) => (
            <blockquote key={q}>«{q}»</blockquote>
          ))}
          <p>
            <Src href={rule.url}>Les hele teksten på Lovdata</Src>
          </p>

          <h4>Den kjedelige forklaringen</h4>
          <p>{rule.boring}</p>

          <Comment>{rule.joke}</Comment>
        </article>
      )}
    </dialog>
  );
}

export function HallOfFame({ data }: { data: SiteData }) {
  const { hof, lovdata } = data;
  const [open, setOpen] = useState<Rule | null>(null);
  const potatoAge = new Date().getFullYear() - 1996;

  return (
    <section id="hall" className="section">
      <SectionHead
        no="2/6"
        title="Æresgalleriet"
        kicker="Åtte regler som gjelder i Norge i dag. Alle sitater er kontrollert ord for ord mot Lovdata. Klikk for å lese."
      />
      <div className="hof-grid">
        {hof.rules.map((r, i) => (
          <button key={r.id} className="folder" onClick={() => setOpen(r)}>
            <span className="folder-tab">
              Sak {i + 1}/{hof.rules.length}
            </span>
            <span className="folder-year">{yearOf(r.refid)}</span>
            <span className="folder-title">{r.nickname}</span>
            <span className="folder-teaser">{r.teaser}</span>
            <span className="folder-open">Åpne saken →</span>
            {r.id === 'potet' && (
              <span className="folder-stamp">
                <Stamp tone="blue" tilt={-12}>
                  {potatoAge} år midl.
                </Stamp>
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="trivia">
        <div>
          <span className="trivia-label">Eldste lov i kraft</span>
          <a href={lovdata.laws.oldest.url} target="_blank" rel="noreferrer">
            {lovdata.laws.oldest.title}
          </a>{' '}
          ({yearOf(lovdata.laws.oldest.refid)})
        </div>
        <div>
          <span className="trivia-label">Eldste sentrale forskrift</span>
          <a href={lovdata.regulations.oldest.url} target="_blank" rel="noreferrer">
            {lovdata.regulations.oldest.title}
          </a>{' '}
          ({yearOf(lovdata.regulations.oldest.refid)})
        </div>
        <div>
          <span className="trivia-label">«Midlertidig» i tittelen</span>
          {num(lovdata.laws.temporaryInTitle)} lover og {num(lovdata.regulations.temporaryInTitle)} forskrifter. Den
          eldste midlertidige loven er fra {yearOf(lovdata.laws.oldestTemporary?.refid ?? '')}.{' '}
          {lovdata.laws.oldestTemporary && <Src href={lovdata.laws.oldestTemporary.url}>Se loven</Src>}
        </div>
        <div>
          <span className="trivia-label">Lengste forskrift</span>
          <a href={lovdata.regulations.longest.url} target="_blank" rel="noreferrer">
            {lovdata.regulations.longest.title}
          </a>
          , {num(lovdata.regulations.longest.words)} ord. Den gjengir EUs kosmetikkforordning med alle vedlegg.
        </div>
      </div>

      <RuleDialog rule={open} onClose={() => setOpen(null)} />
    </section>
  );
}
