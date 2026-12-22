import { lerDaUrl, paraUrl, PADRAO } from './estado';

it('ida e volta pela URL mantém os valores', () => {
  const e = { ...PADRAO, salario: 12345, regime: 'mei' as const, fgts: false, meses: 11 };
  expect(lerDaUrl(paraUrl(e))).toEqual(e);
});
it('valores inválidos voltam ao padrão', () => {
  expect(lerDaUrl('?s=abc&m=40&regime=xyz').salario).toBe(PADRAO.salario);
  expect(lerDaUrl('?m=40').meses).toBe(12);
  expect(lerDaUrl('?regime=xyz').regime).toBe('simples');
});
it('link antigo não traz de volta o benefício contado duas vezes', () => {
  expect(lerDaUrl('?s=8000&b=1200&cu=1200').custos).toBe(0);
  expect(lerDaUrl('?g=500').custos).toBe(500);
});
