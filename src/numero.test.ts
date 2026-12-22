import { lerNumero, mostrarNumero } from './numero';

it.each([
  ['8000', 8000], ['8.000', 8000], ['12.500,75', 12500.75], ['8000,5', 8000.5], ['8000.50', 8000.5],
  ['1.234.567', 1234567], ['R$ 9.300', 9300], ['', 0], ['abc', 0], ['-50', 50],
])('lê "%s" como %d', (texto, valor) => expect(lerNumero(texto)).toBe(valor));

it('mostra com ponto de milhar e volta ao mesmo valor', () => {
  expect(mostrarNumero(12000)).toBe('12.000');
  expect(lerNumero(mostrarNumero(1234.5))).toBe(1234.5);
});
