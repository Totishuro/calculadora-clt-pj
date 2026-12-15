import { renderToString } from 'react-dom/server';
import App from './App';

it('a página renderiza com o veredito e o faturamento equivalente', () => {
  (globalThis as any).window = { location: { search: '?s=10000&f=18000' }, history: { replaceState() {} } };
  const html = renderToString(<App />);
  expect(html).toContain('Calculadora CLT x PJ');
  expect(html).toContain('Para empatar com esse CLT');
  expect(html).toContain('Leonardo Alves');
});
