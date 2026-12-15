import { FGTS, arred } from './regras';
import { inssEmpregado, irrf } from './impostos';

export interface CltEntrada {
  salario: number;
  dependentes: number;
  /** Benefícios pagos pela empresa por mês (VR/VA, plano de saúde, auxílios). */
  beneficiosMensais: number;
  /** PLR ou bônus líquido por ano. */
  plrAnualLiquida: number;
  contarFgts: boolean;
}

export interface CltResultado {
  inssMensal: number;
  irrfMensal: number;
  liquidoMensal: number;
  liquidoFerias: number;
  liquido13: number;
  fgtsAnual: number;
  beneficiosAnuais: number;
  plr: number;
  totalAnual: number;
  mediaMensal: number;
}

export function calcularClt(e: CltEntrada): CltResultado {
  const s = Math.max(0, e.salario);
  const inssMensal = inssEmpregado(s);
  const irrfMensal = irrf({ rendimento: s, inss: inssMensal, dependentes: e.dependentes });
  const liquidoMensal = arred(s - inssMensal - irrfMensal);

  // Mês de férias: salário + 1/3, tributado junto.
  const brutoFerias = s * (4 / 3);
  const inssFerias = inssEmpregado(brutoFerias);
  const liquidoFerias = arred(
    brutoFerias - inssFerias - irrf({ rendimento: brutoFerias, inss: inssFerias, dependentes: e.dependentes }),
  );

  // 13º: tributação exclusiva, sem desconto simplificado.
  const inss13 = inssEmpregado(s);
  const liquido13 = arred(
    s - inss13 - irrf({ rendimento: s, inss: inss13, dependentes: e.dependentes, permitirSimplificado: false }),
  );

  const fgtsAnual = e.contarFgts ? arred(s * FGTS * (12 + 1 + 1 / 3)) : 0;
  const beneficiosAnuais = arred(Math.max(0, e.beneficiosMensais) * 12);
  const plr = Math.max(0, e.plrAnualLiquida);

  const totalAnual = arred(liquidoMensal * 11 + liquidoFerias + liquido13 + fgtsAnual + beneficiosAnuais + plr);
  return {
    inssMensal, irrfMensal, liquidoMensal, liquidoFerias, liquido13,
    fgtsAnual, beneficiosAnuais, plr, totalAnual, mediaMensal: arred(totalAnual / 12),
  };
}
