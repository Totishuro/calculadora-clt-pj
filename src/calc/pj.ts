import {
  ANEXO_III, ANEXO_V, FATOR_R_MINIMO, MEI_DAS, MEI_LIMITE_ANUAL, SALARIO_MINIMO, SIMPLES_LIMITE,
  DIVIDENDOS_LIMITE_MENSAL, arred, type FaixaSimples,
} from './regras';
import { inssProLabore, irrf } from './impostos';

export type RegimePj = 'simples' | 'mei';
export type ModoProLabore = 'auto' | 'fatorR' | 'minimo';

export interface PjEntrada {
  faturamentoMensal: number;
  /** Meses faturados no ano (12 = sem pausa; 11 = um mês de folga sem receber). */
  mesesFaturados: number;
  regime: RegimePj;
  modoProLabore: ModoProLabore;
  dependentes: number;
  contadorMensal: number;
  /** Outros gastos só do PJ (equipamento, internet, coworking). Plano de saúde e VR ficam
   *  de fora: já entram como benefício do CLT, e somar aqui contaria duas vezes. */
  custosMensais: number;
}

export interface PjResultado {
  regime: RegimePj;
  anexo: 'III' | 'V' | 'MEI';
  aliquotaEfetiva: number;
  impostoEmpresaMensal: number;
  proLabore: number;
  fatorR: number;
  inssMensal: number;
  irrfMensal: number;
  liquidoMensal: number;
  totalAnual: number;
  mediaMensal: number;
  avisos: string[];
}

export function aliquotaEfetiva(rbt12: number, anexo: ReadonlyArray<FaixaSimples>): number {
  if (rbt12 <= 0) return anexo[0].aliquota;
  const f = anexo.find((x) => rbt12 <= x.ate) ?? anexo[anexo.length - 1];
  return (rbt12 * f.aliquota - f.deducao) / rbt12;
}

function simularSimples(e: PjEntrada, proLabore: number): PjResultado {
  const fat = Math.max(0, e.faturamentoMensal);
  const rbt12 = fat * 12;
  const fatorR = fat > 0 ? proLabore / fat : 0;
  const usaIII = fatorR >= FATOR_R_MINIMO - 1e-9;
  const aliq = aliquotaEfetiva(rbt12, usaIII ? ANEXO_III : ANEXO_V);
  const das = arred(fat * aliq);
  const inssMensal = inssProLabore(proLabore);
  const irrfMensal = irrf({ rendimento: proLabore, inss: inssMensal, dependentes: e.dependentes });
  const liquidoMensal = arred(fat - das - inssMensal - irrfMensal - e.contadorMensal - e.custosMensais);
  const meses = Math.min(12, Math.max(0, e.mesesFaturados));
  const totalAnual = arred((fat - das - inssMensal - irrfMensal) * meses - (e.contadorMensal + e.custosMensais) * 12);

  const avisos: string[] = [];
  if (rbt12 > SIMPLES_LIMITE) avisos.push('Faturamento acima do limite do Simples Nacional (R$ 4,8 milhões por ano).');
  const lucro = fat - das - proLabore - e.contadorMensal;
  if (lucro > DIVIDENDOS_LIMITE_MENSAL) {
    avisos.push('Lucro distribuído acima de R$ 50 mil por mês tem 10% de IR retido (Lei 15.270/2025). Esse valor não está no cálculo.');
  }
  return {
    regime: 'simples', anexo: usaIII ? 'III' : 'V', aliquotaEfetiva: aliq, impostoEmpresaMensal: das,
    proLabore: arred(proLabore), fatorR, inssMensal, irrfMensal, liquidoMensal,
    totalAnual, mediaMensal: arred(totalAnual / 12), avisos,
  };
}

function calcularMei(e: PjEntrada): PjResultado {
  const fat = Math.max(0, e.faturamentoMensal);
  const meses = Math.min(12, Math.max(0, e.mesesFaturados));
  const das = arred(MEI_DAS);
  const liquidoMensal = arred(fat - das - e.contadorMensal - e.custosMensais);
  const totalAnual = arred((fat * meses) - das * 12 - (e.contadorMensal + e.custosMensais) * 12);
  const avisos = [
    'Desenvolvimento, análise de sistemas e consultoria não podem ser MEI. Confira se a sua atividade está na lista permitida.',
  ];
  if (fat * meses > MEI_LIMITE_ANUAL) {
    avisos.unshift(`Faturamento acima do limite do MEI em 2027 (R$ ${MEI_LIMITE_ANUAL.toLocaleString('pt-BR')} por ano). Nesse caso o MEI não vale.`);
  }
  return {
    regime: 'mei', anexo: 'MEI', aliquotaEfetiva: fat > 0 ? das / fat : 0, impostoEmpresaMensal: das,
    proLabore: 0, fatorR: 0, inssMensal: 0, irrfMensal: 0, liquidoMensal,
    totalAnual, mediaMensal: arred(totalAnual / 12), avisos,
  };
}

export function calcularPj(e: PjEntrada): PjResultado {
  if (e.regime === 'mei') return calcularMei(e);
  const fat = Math.max(0, e.faturamentoMensal);
  const proLaboreFatorR = Math.max(SALARIO_MINIMO, Math.ceil(Math.round(fat * FATOR_R_MINIMO * 1e6) / 1e4) / 100);
  const comFatorR = simularSimples(e, proLaboreFatorR);
  const comMinimo = simularSimples(e, SALARIO_MINIMO);
  if (e.modoProLabore === 'fatorR') return comFatorR;
  if (e.modoProLabore === 'minimo') return comMinimo;
  return comFatorR.totalAnual >= comMinimo.totalAnual ? comFatorR : comMinimo;
}

/** Faturamento mensal de PJ que empata com um ganho anual (busca binária). */
export function faturamentoEquivalente(alvoAnual: number, base: Omit<PjEntrada, 'faturamentoMensal'>): number {
  let lo = 0;
  let hi = Math.max(10000, alvoAnual);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (calcularPj({ ...base, faturamentoMensal: mid }).totalAnual < alvoAnual) lo = mid;
    else hi = mid;
  }
  return Math.ceil(hi);
}
