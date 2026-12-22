import type { ModoProLabore, RegimePj } from './calc';

export interface Estado {
  salario: number;
  dependentes: number;
  beneficios: number;
  plr: number;
  fgts: boolean;
  faturamento: number;
  meses: number;
  regime: RegimePj;
  proLabore: ModoProLabore;
  contador: number;
  custos: number;
}

export const PADRAO: Estado = {
  salario: 8000, dependentes: 0, beneficios: 1200, plr: 0, fgts: true,
  faturamento: 12000, meses: 12, regime: 'simples', proLabore: 'auto', contador: 300, custos: 0,
};

const num = (v: string | null, padrao: number) => {
  const n = v === null ? NaN : Number(v);
  return Number.isFinite(n) && n >= 0 ? n : padrao;
};

/** Lê o estado da URL, para o link compartilhado abrir com os mesmos números. */
export function lerDaUrl(search: string): Estado {
  const p = new URLSearchParams(search);
  const regime = p.get('regime');
  const pl = p.get('pl');
  return {
    salario: num(p.get('s'), PADRAO.salario),
    dependentes: Math.floor(num(p.get('d'), PADRAO.dependentes)),
    beneficios: num(p.get('b'), PADRAO.beneficios),
    plr: num(p.get('plr'), PADRAO.plr),
    fgts: p.get('fgts') !== '0',
    faturamento: num(p.get('f'), PADRAO.faturamento),
    meses: Math.min(12, Math.max(1, Math.floor(num(p.get('m'), PADRAO.meses)))),
    regime: regime === 'mei' ? 'mei' : 'simples',
    proLabore: pl === 'fatorR' || pl === 'minimo' ? pl : 'auto',
    contador: num(p.get('c'), PADRAO.contador),
    // Links antigos traziam `cu` com o plano de saúde e o VR, que já contam no CLT. Por isso o nome novo.
    custos: num(p.get('g'), PADRAO.custos),
  };
}

export function paraUrl(e: Estado): string {
  const p = new URLSearchParams({
    s: String(e.salario), d: String(e.dependentes), b: String(e.beneficios), plr: String(e.plr),
    fgts: e.fgts ? '1' : '0', f: String(e.faturamento), m: String(e.meses), regime: e.regime,
    pl: e.proLabore, c: String(e.contador), g: String(e.custos),
  });
  return `?${p.toString()}`;
}
