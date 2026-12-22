import {
  inssEmpregado, inssProLabore, irrf, reducaoIR, calcularClt, calcularPj, aliquotaEfetiva,
  faturamentoEquivalente, ANEXO_III, ANEXO_V, MEI_DAS,
} from './index';

describe('INSS empregado 2026', () => {
  it('primeira faixa', () => expect(inssEmpregado(1621)).toBe(121.58));
  it('salário de 5 mil', () => expect(inssEmpregado(5000)).toBe(501.51));
  it('limitado ao teto', () => {
    expect(inssEmpregado(8475.55)).toBe(988.09);
    expect(inssEmpregado(30000)).toBe(988.09);
  });
  it('pró-labore 11% limitado ao teto', () => {
    expect(inssProLabore(1621)).toBe(178.31);
    expect(inssProLabore(20000)).toBe(932.31);
  });
});

describe('IRRF com redução da Lei 15.270/2025', () => {
  it('exemplo da Receita: 5.900 com INSS 635,60 vira 345,92', () => {
    expect(irrf({ rendimento: 5900, inss: 635.6 })).toBe(345.92);
  });
  it('isento até 5 mil', () => {
    expect(irrf({ rendimento: 5000, inss: inssEmpregado(5000) })).toBe(0);
  });
  it('redução some em 7.350', () => {
    expect(reducaoIR(7350, 1000)).toBeLessThan(0.01);
    expect(reducaoIR(8000, 1000)).toBe(0);
  });
  it('dependente reduz o imposto', () => {
    const sem = irrf({ rendimento: 10000, inss: inssEmpregado(10000) });
    const com = irrf({ rendimento: 10000, inss: inssEmpregado(10000), dependentes: 2 });
    expect(sem - com).toBeCloseTo(2 * 189.59 * 0.275, 1);
  });
});

describe('CLT', () => {
  const base = { salario: 10000, dependentes: 0, beneficiosMensais: 0, plrAnualLiquida: 0, contarFgts: true };
  it('líquido mensal = bruto - INSS - IR', () => {
    const r = calcularClt(base);
    expect(r.inssMensal).toBe(988.09);
    expect(r.liquidoMensal).toBeCloseTo(10000 - 988.09 - r.irrfMensal, 2);
  });
  it('FGTS de 8% sobre 13,33 salários', () => {
    expect(calcularClt(base).fgtsAnual).toBeCloseTo(10000 * 0.08 * (13 + 1 / 3), 1);
  });
  it('sem FGTS e com benefícios', () => {
    const r = calcularClt({ ...base, contarFgts: false, beneficiosMensais: 1000 });
    expect(r.fgtsAnual).toBe(0);
    expect(r.beneficiosAnuais).toBe(12000);
  });
  it('total anual é maior que 12 salários líquidos (13º e 1/3 de férias)', () => {
    const r = calcularClt({ ...base, contarFgts: false });
    expect(r.totalAnual).toBeGreaterThan(r.liquidoMensal * 13);
  });
});

describe('Simples Nacional', () => {
  it('alíquota efetiva Anexo III e V em 240 mil', () => {
    expect(aliquotaEfetiva(240000, ANEXO_III)).toBeCloseTo(0.073, 6);
    expect(aliquotaEfetiva(240000, ANEXO_V)).toBeCloseTo(0.16125, 6);
  });
  const pj = { faturamentoMensal: 20000, mesesFaturados: 12, regime: 'simples' as const, modoProLabore: 'auto' as const, dependentes: 0, contadorMensal: 300, custosMensais: 0 };
  it('fator R com pró-labore de 28% cai no Anexo III', () => {
    const r = calcularPj({ ...pj, modoProLabore: 'fatorR' });
    expect(r.anexo).toBe('III');
    expect(r.proLabore).toBe(5600);
    expect(r.fatorR).toBeCloseTo(0.28, 6);
  });
  it('pró-labore mínimo cai no Anexo V', () => {
    expect(calcularPj({ ...pj, modoProLabore: 'minimo' }).anexo).toBe('V');
  });
  it('modo automático escolhe o melhor', () => {
    const a = calcularPj(pj).totalAnual;
    expect(a).toBe(Math.max(
      calcularPj({ ...pj, modoProLabore: 'fatorR' }).totalAnual,
      calcularPj({ ...pj, modoProLabore: 'minimo' }).totalAnual,
    ));
  });
  it('meses sem faturar reduzem o anual', () => {
    expect(calcularPj({ ...pj, mesesFaturados: 11 }).totalAnual).toBeLessThan(calcularPj(pj).totalAnual);
  });
});

describe('MEI', () => {
  const mei = { faturamentoMensal: 8000, mesesFaturados: 12, regime: 'mei' as const, modoProLabore: 'auto' as const, dependentes: 0, contadorMensal: 0, custosMensais: 0 };
  it('DAS fixo', () => {
    expect(calcularPj(mei).impostoEmpresaMensal).toBeCloseTo(MEI_DAS, 2);
  });
  it('avisa acima de 110 mil por ano', () => {
    expect(calcularPj({ ...mei, faturamentoMensal: 10000 }).avisos[0]).toMatch(/limite do MEI/);
    expect(calcularPj(mei).avisos.some((a) => a.includes('limite do MEI'))).toBe(false);
  });
});

describe('Faturamento equivalente', () => {
  it('o faturamento encontrado empata com o CLT', () => {
    const clt = calcularClt({ salario: 12000, dependentes: 0, beneficiosMensais: 1200, plrAnualLiquida: 0, contarFgts: true });
    const base = { mesesFaturados: 12, regime: 'simples' as const, modoProLabore: 'auto' as const, dependentes: 0, contadorMensal: 300, custosMensais: 600 };
    const fat = faturamentoEquivalente(clt.totalAnual, base);
    expect(calcularPj({ ...base, faturamentoMensal: fat }).totalAnual).toBeGreaterThanOrEqual(clt.totalAnual);
    expect(calcularPj({ ...base, faturamentoMensal: fat - 50 }).totalAnual).toBeLessThan(clt.totalAnual);
  });
});

describe('Benefício conta uma vez', () => {
  it('R$ 8 mil de CLT com R$ 1.200 de benefícios empata perto de R$ 9.803', () => {
    const clt = calcularClt({ salario: 8000, dependentes: 0, beneficiosMensais: 1200, plrAnualLiquida: 0, contarFgts: true });
    const fat = faturamentoEquivalente(clt.totalAnual, { mesesFaturados: 12, regime: 'simples', modoProLabore: 'auto', dependentes: 0, contadorMensal: 300, custosMensais: 0 });
    expect(fat).toBe(9803);
  });
});

describe('Fator R sem erro de arredondamento', () => {
  it('modo automático nunca cai no Anexo V por centavos', () => {
    const base = { mesesFaturados: 12, regime: 'simples' as const, modoProLabore: 'fatorR' as const, dependentes: 0, contadorMensal: 0, custosMensais: 0 };
    for (let f = 5000; f < 60000; f += 7.77) {
      expect(calcularPj({ ...base, faturamentoMensal: f }).anexo).toBe('III');
    }
  });
});
