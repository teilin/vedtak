import type { ReactNode } from 'react';

/** A small source link shown after a claim. Every number on the site gets one. */
export function Src({ href, children = 'Kilde' }: { href: string; children?: ReactNode }) {
  return (
    <a className="src" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export function Stamp({ children, tone = 'red', tilt = -8 }: { children: ReactNode; tone?: 'red' | 'blue'; tilt?: number }) {
  return (
    <span className={`stamp stamp-${tone}`} style={{ transform: `rotate(${tilt}deg)` }}>
      {children}
    </span>
  );
}

export function SectionHead({ no, title, kicker }: { no: string; title: string; kicker?: string }) {
  return (
    <header className="section-head">
      <div className="case-no">Sak {no}</div>
      <h2>{title}</h2>
      {kicker && <p className="kicker">{kicker}</p>}
    </header>
  );
}

/** Our own opinion or joke, visibly separated from the facts. */
export function Comment({ children }: { children: ReactNode }) {
  return (
    <aside className="comment">
      <span className="comment-label">Vår kommentar</span>
      {children}
    </aside>
  );
}

/** The honest small print. */
export function Honest({ title = 'Ærlig talt', children }: { title?: string; children: ReactNode }) {
  return (
    <aside className="honest">
      <strong>{title}:</strong> {children}
    </aside>
  );
}

export function StatTile({ value, label, src }: { value: string; label: ReactNode; src?: string }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">
        {label} {src && <Src href={src} />}
      </div>
    </div>
  );
}
