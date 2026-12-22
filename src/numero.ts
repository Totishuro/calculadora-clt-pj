/** Lê um número digitado no padrão brasileiro: "8.000", "8000,50" ou "8000.5". */
export function lerNumero(texto: string): number {
  const t = texto.replace(/[^\d.,]/g, '');
  const pontoDecimal = !t.includes(',') && /^\d+\.\d{1,2}$/.test(t);
  const limpo = pontoDecimal ? t : t.replace(/\./g, '').replace(',', '.');
  const n = Number.parseFloat(limpo);
  return Number.isFinite(n) ? n : 0;
}

export const mostrarNumero = (v: number) => v.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
