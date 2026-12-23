import { useEffect, useState } from 'react';

export type Values = Record<string, number | null>;

export interface Meta {
  table?: string;
  source: string;
  url: string;
  updated?: string;
  fetched: string;
  note?: string;
}

export interface Series {
  code: string;
  label: string;
  values: Values;
}

export interface Sectors {
  meta: Meta;
  years: string[];
  series: Series[];
}
export interface Population {
  meta: Meta;
  years: string[];
  values: Values;
}
export interface StateOccupations {
  meta: Meta;
  years: string[];
  occupations: Series[];
}
export interface StateAgencies {
  meta: Meta;
  years: string[];
  units: (Series & { sub: boolean })[];
}
export interface MunicipalFunctions {
  meta: Meta;
  years: string[];
  functions: Series[];
}

interface DocRef {
  refid: string;
  title: string;
  url: string;
}
export interface RuleSet {
  count: number;
  totalWords: number;
  oldest: DocRef;
  longest: DocRef & { words: number };
  temporaryInTitle: number;
  oldestTemporary: DocRef | null;
}
export interface Lovdata {
  meta: Meta;
  laws: RuleSet;
  regulations: RuleSet;
  other: { type: string; label: string; count: number }[];
  history: {
    source: string;
    note: string;
    points: { year: number; laws: number; regulations: number; url: string | null; lawsNote?: string }[];
  };
}

export interface Rule {
  id: string;
  refid: string;
  base: 'NL' | 'SF';
  paragraph?: string;
  nickname: string;
  teaser: string;
  quotes: string[];
  joke: string;
  boring: string;
  title: string;
  ministry: string | null;
  inForceFrom: string | null;
  url: string;
  verified: boolean;
}
export interface HallOfFame {
  meta: Meta;
  rules: Rule[];
}

export interface SalarySeries {
  occupation: string;
  occupationLabel: string;
  sector: string;
  sectorLabel: string;
  mean: Values;
  median: Values;
  fte: Values;
}
export interface Salaries {
  meta: Meta;
  years: string[];
  series: SalarySeries[];
}
export interface Cpi {
  meta: Meta;
  years: string[];
  values: Values;
}
export interface Sls {
  meta: Meta;
  years: { year: number; average: number; positions: number; growth: number; url: string; note?: string }[];
  frontfag: { year: number; growth: number }[];
  frontfagUrl: string;
  abolition: { text: string; url: string };
}

export interface HealthStaff {
  meta: Meta;
  years: string[];
  series: { region: string; regionLabel: string; code: string; label: string; values: Values }[];
}
export interface DirectorRow {
  name: string;
  region?: string;
  type?: 'RHF' | 'HF';
  directors: number;
  cost: number;
  employees: number;
  wageCosts: number;
}
export interface HealthLeaders {
  meta: Meta;
  directors: {
    question: string;
    url: string;
    answerUrl: string;
    note: string;
    quote: string;
    central: DirectorRow[];
    trusts: DirectorRow[];
  };
  comms: { question: string; url: string; note: string; year: number; rows: { name: string; total: number }[] };
  admin: {
    question: string;
    url: string;
    note: string;
    regions: { region: string; text: string }[];
    typo: string;
  };
  ceo: {
    source: string;
    url: string;
    note: string;
    rhf: { name: string; y2024: number; y2025: number | null; growth: number | null; note?: string }[];
    hfNord: { name: string; y2025: number; growth: number | null }[];
    benchmark: { text: string; value: number; source: string; url: string };
  };
  efficiency: { text: string; url: string };
}

export interface SiteData {
  sectors: Sectors;
  population: Population;
  occupations: StateOccupations;
  agencies: StateAgencies;
  municipal: MunicipalFunctions;
  lovdata: Lovdata;
  hof: HallOfFame;
  salaries: Salaries;
  cpi: Cpi;
  sls: Sls;
  healthStaff: HealthStaff;
  healthLeaders: HealthLeaders;
}

const files = {
  sectors: 'sectors.json',
  population: 'population.json',
  occupations: 'state-occupations.json',
  agencies: 'state-agencies.json',
  municipal: 'municipal-functions.json',
  lovdata: 'lovdata.json',
  hof: 'halloffame.json',
  salaries: 'salaries.json',
  cpi: 'cpi.json',
  sls: 'sls.json',
  healthStaff: 'health-staff.json',
  healthLeaders: 'health-leaders.json',
} as const;

async function loadAll(): Promise<SiteData> {
  const entries = await Promise.all(
    Object.entries(files).map(async ([key, file]) => {
      const res = await fetch(`${import.meta.env.BASE_URL}data/${file}`);
      if (!res.ok) throw new Error(`Kunne ikke hente ${file} (${res.status})`);
      return [key, await res.json()] as const;
    }),
  );
  return Object.fromEntries(entries) as unknown as SiteData;
}

export function useSiteData() {
  const [data, setData] = useState<SiteData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    loadAll().then(setData, (e: Error) => setError(e.message));
  }, []);
  return { data, error };
}

export const series = (list: Series[], code: string) => {
  const s = list.find((x) => x.code === code);
  if (!s) throw new Error(`Mangler serie ${code}`);
  return s;
};
