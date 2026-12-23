import type { SiteData } from '../data';
import { num } from '../format';
import { Stamp } from './bits';

export function Hero({ data }: { data: SiteData }) {
  const { lovdata } = data;
  const today = new Date().toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <section className="hero">
      <div className="letter">
        <div className="letter-top">
          <div className="sender">
            <strong>Avdeling for midlertidige løsninger</strong>
            <span>En fiktiv etat. Dessverre det eneste fiktive her.</span>
          </div>
          <dl className="ref">
            <dt>Vår ref.</dt>
            <dd>1996/0498-MIDL</dd>
            <dt>Dato</dt>
            <dd>{today}</dd>
            <dt>Gradering</dt>
            <dd>Åpen (dessverre)</dd>
          </dl>
        </div>

        <h1>
          <span className="eyebrow">Vedtak</span>
          om at Norge har ganske mange regler
        </h1>

        <p className="lead">
          <strong>Saken gjelder:</strong> Norge.
          <br />
          <strong>Resultat:</strong> {num(lovdata.laws.count)} lover og {num(lovdata.regulations.count)} sentrale
          forskrifter er i kraft i dag. Den eldste loven er fra 1687. En potet har vært midlertidig siden 1996.
        </p>

        <p>
          Denne siden er satire. Tallene er det ikke. Alt vi påstår, lenker til SSB, Lovdata eller den
          regelen det gjelder. Der regelen har en fornuftig begrunnelse, sier vi det også. Det er
          mer enn mange regler gjør.
        </p>

        <div className="letter-foot">
          <div>
            <p className="appeal">
              Vedtaket kan påklages innen tre uker. Klagen behandles innen rimelig tid, se forskrift om rimelig tid
              (ikke vedtatt).
            </p>
            <a className="scroll-hint" href="#taarnet">
              Bla ned for å lese saksdokumentene ↓
            </a>
          </div>
          <div className="hero-stamps">
            <Stamp tilt={-9}>Vedtatt</Stamp>
            <Stamp tone="blue" tilt={6}>
              Midlertidig
            </Stamp>
          </div>
        </div>
      </div>
    </section>
  );
}
