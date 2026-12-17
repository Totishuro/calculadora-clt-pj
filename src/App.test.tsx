import { renderToString } from 'react-dom/server';
import App from './App';

it('a página renderiza com o veredito e o faturamento equivalente', () => {
  (globalThis as any).window = { location: { search: '?s=10000&f=18000' }, history: { replaceState() {} } };
  const html = renderToString(<App />);
  expect(html).toContain('Calculadora CLT x PJ');
  expect(html).toContain('Para empatar com esse CLT');
  expect(html).toContain('Leonardo Alves');
});

it('com salário zero não calcula e pede o valor', () => {
  (globalThis as any).window = { location: { search: '?s=0&f=0' }, history: { replaceState() {} } };
  const html = renderToString(<App />);
  expect(html.replace(/<!-- -->/g, '')).toContain('Para comparar, preencha o salário bruto mensal do CLT e o faturamento mensal do PJ');
  expect(html).toContain('Informe um salário maior que zero.');
  expect(html).not.toContain('Para empatar com esse CLT');
});
