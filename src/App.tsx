import { useSiteData } from './data';
import { Agencies } from './components/Agencies';
import { HallOfFame } from './components/HallOfFame';
import { HealthTrusts } from './components/HealthTrusts';
import { Headcount } from './components/Headcount';
import { Hero } from './components/Hero';
import { Leaders } from './components/Leaders';
import { Occupations } from './components/Occupations';
import { Sources } from './components/Sources';
import { Tower } from './components/Tower';

export function App() {
  const { data, error } = useSiteData();

  return (
    <>
      <nav className="topbar">
        <a href="#" className="brand">
          <span className="brand-mark">V</span> vedtak
        </a>
        <div className="topnav">
          <a href="#taarnet">Tårnet</a>
          <a href="#hall">Æresgalleriet</a>
          <a href="#ansatte">Ansatte</a>
          <a href="#yrker">Yrker</a>
          <a href="#ledere">Ledere</a>
          <a href="#helse">Helseforetak</a>
          <a href="#etater">Etater</a>
          <a href="#kilder">Kilder</a>
        </div>
        <span className="satire-badge">Satire · ekte tall</span>
      </nav>
      <main>
        {error && <p className="loading">Saken kunne ikke behandles: {error}</p>}
        {!data && !error && <p className="loading">Saken er under behandling …</p>}
        {data && (
          <>
            <Hero data={data} />
            <Tower data={data} />
            <HallOfFame data={data} />
            <Headcount data={data} />
            <Occupations data={data} />
            <Leaders data={data} />
            <HealthTrusts data={data} />
            <Agencies data={data} />
            <Sources data={data} />
          </>
        )}
      </main>
      <footer className="footer">
        <p>
          vedtak.devgeek.io · Ikke en offentlig etat · Satire basert på åpne data fra SSB, Lovdata, regjeringen.no og Stortinget · Ingen poteter ble
          importert under arbeidet med denne siden.
        </p>
      </footer>
    </>
  );
}
