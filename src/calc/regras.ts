/**
 * Regras e tabelas usadas na calculadora.
 * Todas as tabelas ficam aqui para facilitar a atualização anual.
 *
 * Situação em 15/12/2026: as tabelas de 2027 (INSS e salário mínimo) ainda não
 * foram publicadas. Até lá valem os valores de 2026 abaixo. Quando sair a
 * portaria do INSS de 2027 (normalmente em janeiro), basta trocar este arquivo.
 */

export const VIGENCIA = 'Tabelas vigentes em dez/2026 (INSS e mínimo de 2027 ainda não publicados)';

/** Salário mínimo 2026 (Decreto 12.797/2025). */
export const SALARIO_MINIMO = 1621.0;

/** INSS do empregado 2026, progressivo (Portaria Interministerial MPS/MF nº 13/2026). */
export const INSS_FAIXAS: ReadonlyArray<{ ate: number; aliquota: number }> = [
  { ate: 1621.0, aliquota: 0.075 },
  { ate: 2902.84, aliquota: 0.09 },
  { ate: 4354.27, aliquota: 0.12 },
  { ate: 8475.55, aliquota: 0.14 },
];
export const INSS_TETO = 8475.55;

/** Contribuinte individual sobre pró-labore (Lei 8.212/91, art. 21). */
export const INSS_PRO_LABORE = 0.11;

/** IRRF mensal: tabela progressiva vigente desde 05/2025 (Lei 15.191/2025). */
export const IRRF_FAIXAS: ReadonlyArray<{ ate: number; aliquota: number; deducao: number }> = [
  { ate: 2428.8, aliquota: 0, deducao: 0 },
  { ate: 2826.65, aliquota: 0.075, deducao: 182.16 },
  { ate: 3751.05, aliquota: 0.15, deducao: 394.16 },
  { ate: 4664.68, aliquota: 0.225, deducao: 675.49 },
  { ate: Infinity, aliquota: 0.275, deducao: 908.73 },
];
export const IRRF_DEDUCAO_DEPENDENTE = 189.59;
export const IRRF_DESCONTO_SIMPLIFICADO = 607.2;

/** Redução do IR a partir de 2026 (Lei 15.270/2025). */
export const REDUCAO_IR = {
  isencaoAte: 5000.0,
  reducaoMaxima: 312.89,
  faixaAte: 7350.0,
  constante: 978.62,
  fator: 0.133145,
};

/** FGTS: 8% depositado pela empresa (Lei 8.036/90). */
export const FGTS = 0.08;

/** Simples Nacional: Anexos III e V da LC 123/2006. */
export type FaixaSimples = { ate: number; aliquota: number; deducao: number };
export const ANEXO_III: ReadonlyArray<FaixaSimples> = [
  { ate: 180000, aliquota: 0.06, deducao: 0 },
  { ate: 360000, aliquota: 0.112, deducao: 9360 },
  { ate: 720000, aliquota: 0.135, deducao: 17640 },
  { ate: 1800000, aliquota: 0.16, deducao: 35640 },
  { ate: 3600000, aliquota: 0.21, deducao: 125640 },
  { ate: 4800000, aliquota: 0.33, deducao: 648000 },
];
export const ANEXO_V: ReadonlyArray<FaixaSimples> = [
  { ate: 180000, aliquota: 0.155, deducao: 0 },
  { ate: 360000, aliquota: 0.18, deducao: 4500 },
  { ate: 720000, aliquota: 0.195, deducao: 9900 },
  { ate: 1800000, aliquota: 0.205, deducao: 17100 },
  { ate: 3600000, aliquota: 0.23, deducao: 62100 },
  { ate: 4800000, aliquota: 0.305, deducao: 540000 },
];
export const SIMPLES_LIMITE = 4800000;
/** Fator R mínimo para atividades do Anexo V serem tributadas no Anexo III (LC 123, art. 18, §5º-J). */
export const FATOR_R_MINIMO = 0.28;

/** MEI: limite anual 2027 (LC 238/2026). Sobe para 140 mil em 2028. */
export const MEI_LIMITE_ANUAL = 110000;
/** DAS do MEI de serviços: 5% do mínimo (INSS) + R$ 5 de ISS. */
export const MEI_DAS = SALARIO_MINIMO * 0.05 + 5;

/** Dividendos acima de R$ 50 mil por mês da mesma empresa têm 10% retido (Lei 15.270/2025). */
export const DIVIDENDOS_LIMITE_MENSAL = 50000;
export const DIVIDENDOS_ALIQUOTA = 0.1;

export const arred = (v: number) => Math.round(v * 100 + (v >= 0 ? 1e-7 : -1e-7)) / 100;
