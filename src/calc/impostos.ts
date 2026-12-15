import {
  INSS_FAIXAS, INSS_TETO, INSS_PRO_LABORE, IRRF_FAIXAS, IRRF_DEDUCAO_DEPENDENTE,
  IRRF_DESCONTO_SIMPLIFICADO, REDUCAO_IR, arred,
} from './regras';

/** INSS do empregado, progressivo por faixa, limitado ao teto. */
export function inssEmpregado(salario: number): number {
  const base = Math.min(Math.max(salario, 0), INSS_TETO);
  let total = 0;
  let anterior = 0;
  for (const f of INSS_FAIXAS) {
    if (base <= anterior) break;
    total += (Math.min(base, f.ate) - anterior) * f.aliquota;
    anterior = f.ate;
  }
  return arred(total);
}

/** INSS de 11% sobre pró-labore, limitado ao teto. */
export function inssProLabore(proLabore: number): number {
  return arred(Math.min(Math.max(proLabore, 0), INSS_TETO) * INSS_PRO_LABORE);
}

function tabelaProgressiva(base: number): number {
  if (base <= 0) return 0;
  const f = IRRF_FAIXAS.find((x) => base <= x.ate)!;
  return Math.max(0, base * f.aliquota - f.deducao);
}

/** Redução da Lei 15.270/2025, calculada sobre o rendimento tributável bruto. */
export function reducaoIR(rendimento: number, impostoNormal: number): number {
  const r = REDUCAO_IR;
  let reducao = 0;
  if (rendimento <= r.isencaoAte) reducao = Math.min(impostoNormal, r.reducaoMaxima);
  else if (rendimento <= r.faixaAte) reducao = Math.max(0, r.constante - r.fator * rendimento);
  return Math.min(reducao, impostoNormal);
}

export interface IrrfEntrada {
  rendimento: number;
  inss: number;
  dependentes?: number;
  /** Desconto simplificado (opcional, usado no mês). Não se aplica ao 13º. */
  permitirSimplificado?: boolean;
}

/** IRRF mensal: usa o que for mais vantajoso entre deduções legais e desconto simplificado, depois aplica a redução de 2026. */
export function irrf({ rendimento, inss, dependentes = 0, permitirSimplificado = true }: IrrfEntrada): number {
  const baseLegal = rendimento - inss - dependentes * IRRF_DEDUCAO_DEPENDENTE;
  let imposto = tabelaProgressiva(baseLegal);
  if (permitirSimplificado) {
    imposto = Math.min(imposto, tabelaProgressiva(rendimento - IRRF_DESCONTO_SIMPLIFICADO));
  }
  imposto -= reducaoIR(rendimento, imposto);
  return arred(Math.max(0, imposto));
}
