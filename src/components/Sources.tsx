import type { SiteData } from '../data';
import { longDate } from '../format';

export function Sources({ data }: { data: SiteData }) {
  const metas = [data.sectors, data.population, data.occupations, data.agencies, data.municipal, data.salaries, data.cpi, data.healthStaff].map(
    (d) => d.meta,
  );
  return (
    <section id="kilder" className="section sources">
      <h2>Kilder og metode</h2>
      <p>
        Tallene hentes automatisk fra åpne data og lagres som statiske JSON-filer. Unntakene er lederlønnssystemet og helseforetakenes direktørtall og lederlønn, der vi har skrevet av tallene fra regjeringen.no, Stortinget og styredokumenter for hånd. Ingenting er anslått av oss, bortsett
        fra der det står.
      </p>
      <ul>
        {metas.map((m) => (
          <li key={m.url}>
            <a href={m.url} target="_blank" rel="noreferrer">
              {m.table}
            </a>
            . {m.note} Hentet {longDate(m.fetched)}.
          </li>
        ))}
        <li>
          <a href={data.lovdata.meta.url} target="_blank" rel="noreferrer">
            Lovdata, offentlige data
          </a>{' '}
          (NLOD 2.0): gjeldende lover og sentrale forskrifter, hentet {longDate(data.lovdata.meta.fetched)}. Brukes til
          antall regler og til å kontrollere hvert sitat i æresgalleriet ord for ord.
        </li>
        <li>
          <a href={data.sls.meta.url} target="_blank" rel="noreferrer">
            Statens lederlønnssystem
          </a>
          : {data.sls.meta.note} Hver årgang lenker til sin egen side i tabellen under «Lederne».
        </li>
        <li>
          Stortinget, skriftlige spørsmål til helse- og omsorgsministeren:{' '}
          <a href={data.healthLeaders.directors.url} target="_blank" rel="noreferrer">
            {data.healthLeaders.directors.question}
          </a>
          ,{' '}
          <a href={data.healthLeaders.comms.url} target="_blank" rel="noreferrer">
            {data.healthLeaders.comms.question}
          </a>{' '}
          og{' '}
          <a href={data.healthLeaders.admin.url} target="_blank" rel="noreferrer">
            {data.healthLeaders.admin.question}
          </a>
          . Direktørlønn fra{' '}
          <a href={data.healthLeaders.ceo.url} target="_blank" rel="noreferrer">
            {data.healthLeaders.ceo.source}
          </a>
          . Skrevet av for hånd.
        </li>
        <li>
          {data.lovdata.history.source}: historiske tall i regeltårnet. {data.lovdata.history.note}{' '}
          {data.lovdata.history.points
            .filter((p) => p.url)
            .map((p) => (
              <span key={p.year}>
                <a href={p.url!} target="_blank" rel="noreferrer">
                  Årsmelding {p.year}
                </a>{' '}
              </span>
            ))}
        </li>
        <li>
          <a href="https://www.faktisk.no/faktasjekk/misvisende-om-regeleksplosjon/125998" target="_blank" rel="noreferrer">
            Faktisk.no: Misvisende om «regeleksplosjon»
          </a>
          , om hvorfor vi ikke teller regler etter vedtaksår.
        </li>
      </ul>
      <p className="small">
        Satire: kommentarer merket «Vår kommentar» er våre egne meninger og spøker. Alt annet skal være fakta. Finner du en
        feil, er det ikke et vedtak, bare en feil, og vi retter den.
      </p>
    </section>
  );
}
