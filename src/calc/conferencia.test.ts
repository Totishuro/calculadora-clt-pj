import { calcularClt } from './index';

// Conferência contra cálculo à mão (tabelas 2026: INSS Portaria MPS/MF 13/2026, IRRF Receita + Lei 15.270/2025).
const casos: Array<[number, number, number, number, number, number]> = [
  // salário, INSS, IRRF, líquido, líquido férias, líquido 13º
  [2000, 155.69, 0, 1844.31, 2450.98, 1844.31],
  [5000, 501.51, 0, 4498.49, 5300.29, 4474.71],
  [7500, 851.51, 919.6, 5728.89, 7442.36, 5728.89],
  [10000, 988.09, 1569.55, 7442.36, 9859.03, 7442.36],
  [20000, 988.09, 4319.55, 14692.36, 19525.7, 14692.36],
];

describe('Conferência CLT: 5 salários contra cálculo à mão', () => {
  it.each(casos)('salário %d', (salario, inss, ir, liq, ferias, dec) => {
    const r = calcularClt({ salario, dependentes: 0, beneficiosMensais: 0, plrAnualLiquida: 0, contarFgts: false });
    expect(r.inssMensal).toBe(inss);
    expect(r.irrfMensal).toBe(ir);
    expect(r.liquidoMensal).toBe(liq);
    expect(r.liquidoFerias).toBe(ferias);
    expect(r.liquido13).toBe(dec);
  });
});
