const nf = new Intl.NumberFormat('nb-NO');
const pf = new Intl.NumberFormat('nb-NO', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export const num = (n: number) => nf.format(Math.round(n));
export const pct = (n: number) => `${pf.format(n)} %`;
export const signedPct = (n: number) => `${n >= 0 ? '+' : '−'}${pf.format(Math.abs(n))} %`;
export const signed = (n: number) => `${n >= 0 ? '+' : '−'}${nf.format(Math.abs(Math.round(n)))}`;
export const growth = (a: number, b: number) => ((b - a) / a) * 100;

export const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString('nb-NO', { day: 'numeric', month: 'long', year: 'numeric' });
