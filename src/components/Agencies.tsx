import { useMemo, useState } from 'react';
import { series, type SiteData } from '../data';
import { growth, num, pct, signed, signedPct } from '../format';
import { Comment, Honest, SectionHead, Src } from './bits';

type SortKey = 'label' | 'b' | 'd' | 'p';

export function Agencies({ data }: { data: SiteData }) {
  const { agencies, municipal } = data;
  const ys = agencies.years;
  const y0 = ys[0];
  const y1 = ys[ys.length - 1];

  // Municipal administration vs everything else.
  const my = municipal.years;
  const m0 = my[0];
  const m1 = my[my.length - 1];
  const all = series(municipal.functions, 'FG2').values as Record<string, number>;
  const adm = series(municipal.functions, 'FGK1').values as Record<string, number>;
  const share = (y: string) => (adm[y] / all[y]) * 100;

  const rows = useMemo(
    () =>
      agencies.units
        .filter((u) => u.code !== '0')
        .map((u) => {
          const a = u.values[y0];
          const b = u.values[y1];
          // Ministry totals («… med underliggende enheter») are sums of the agencies below them.
          const group = /\.01\.00$/.test(u.code) || /med underliggende enheter/.test(u.label);
          return { code: u.code, label: u.label, sub: u.sub, group, a, b, d: a != null && b != null ? b - a : null };
        }),
    [agencies, y0, y1],
  );

  const [q, setQ] = useState('');
  const [sort, setSort] = useState<SortKey>('d');
  const [desc, setDesc] = useState(true);

  const visible = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = rows.filter((r) => (needle ? r.label.toLowerCase().includes(needle) : !r.group && (r.a ?? 0) >= 300 && r.b != null));
    const val = (r: (typeof rows)[number]) =>
      sort === 'label' ? r.label : sort === 'b' ? r.b ?? -1 : sort === 'd' ? r.d ?? -Infinity : r.a && r.b ? growth(r.a, r.b) : -Infinity;
    list.sort((x, y) => {
      const a = val(x);
      const b = val(y);
      const c = typeof a === 'string' ? a.localeCompare(b as string, 'nb') : (a as number) - (b as number);
      return desc ? -c : c;
    });
    return list.slice(0, needle ? 60 : 15);
  }, [rows, q, sort, desc]);

  const head = (k: SortKey, label: string) => (
    <th aria-sort={sort === k ? (desc ? 'descending' : 'ascending') : 'none'}>
      <button
        className="th-btn"
        onClick={() => {
          if (sort === k) setDesc(!desc);
          else {
            setSort(k);
            setDesc(k !== 'label');
          }
        }}
      >
        {label} {sort === k ? (desc ? '↓' : '↑') : ''}
      </button>
    </th>
  );

  return (
    <section id="etater" className="section">
      <SectionHead
        no="5/5"
        title="Finn din etat"
        kicker={`Ansatte i hver statlige virksomhet, ${y0} og ${y1}. Søk etter etaten du elsker mest.`}
      />

      <div className="muni">
        <h3>Først en tur innom kommunene</h3>
        <p>
          Kommunal administrasjon («administrasjon, styring og fellesutgifter») sysselsatte {num(adm[m0])} personer i {m0}{' '}
          og {num(adm[m1])} i {m1}. Det er {signedPct(growth(adm[m0], adm[m1]))}. Hele kommunesektoren vokste med{' '}
          {signedPct(growth(all[m0], all[m1]))}. Administrasjonens andel gikk dermed fra {pct(share(m0))} til{' '}
          {pct(share(m1))}. <Src href={municipal.meta.url}>SSB tabell 11917</Src>
        </p>
        <Comment>
          Kommunebyråkratiet vokste altså litt saktere enn resten av kommunen. Vi ble like overrasket som deg. Saken er
          sendt på høring.
        </Comment>
      </div>

      <div className="search-row">
        <label htmlFor="etat-search">Søk:</label>
        <input
          id="etat-search"
          type="search"
          placeholder="f.eks. Nav, Skatteetaten, politi, direktorat …"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>
      <p className="table-note">
        {q.trim()
          ? `Viser ${visible.length} treff.`
          : `Viser de 15 virksomhetene med størst endring blant virksomheter som hadde minst 300 ansatte i ${y0}. Departementenes totaler vises bare ved søk. Klikk på kolonnene for å sortere.`}
      </p>
      <div className="table-wrap">
        <table className="agency-table">
          <thead>
            <tr>
              {head('label', 'Virksomhet')}
              <th>{y0}</th>
              {head('b', y1)}
              {head('d', 'Endring')}
              {head('p', 'Prosent')}
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.code} className={r.sub ? 'is-sub' : ''}>
                <td>{r.label}</td>
                <td>{r.a != null ? num(r.a) : '–'}</td>
                <td>{r.b != null ? num(r.b) : '–'}</td>
                <td className={r.d == null ? '' : r.d >= 0 ? 'up' : 'down'}>{r.d != null ? signed(r.d) : '–'}</td>
                <td>{r.a && r.b ? signedPct(growth(r.a, r.b)) : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Honest>
        Etater blir slått sammen, splittet og flyttet hele tiden. En virksomhet som har «vokst» kraftig, kan ha fått
        oppgaver og folk fra en annen. En strek (–) betyr at virksomheten ikke fantes i SSBs tabell det året. Hele tabellen
        er her: <Src href={agencies.meta.url}>SSB tabell 12623</Src>
      </Honest>
    </section>
  );
}
