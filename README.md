# Calculadora CLT x PJ 2027

Ferramenta gratuita que compara o que sobra no bolso como CLT e como PJ, e mostra quanto um PJ precisa faturar para empatar com um salário CLT.

Feita por [Leonardo Alves](https://leoasjrportifolio.vercel.app).

## O que entra no cálculo

- **CLT:** INSS progressivo, IR com a redução da Lei 15.270/2025 (isento até R$ 5 mil), 13º, férias com 1/3, FGTS de 8%, benefícios e PLR.
- **PJ no Simples Nacional:** Anexos III e V da LC 123/2006, Fator R de 28% com pró-labore automático, INSS de 11% e IR do pró-labore, contador e outros gastos. Benefícios contam uma vez só, no lado CLT.
- **MEI:** DAS fixo e limite de R$ 110 mil por ano em 2027 (LC 238/2026).

Todas as tabelas ficam em `src/calc/regras.ts`. Em dez/2026 a tabela do INSS e o salário mínimo de 2027 ainda não tinham saído, então valem os de 2026 até a atualização.

## Fontes

- INSS 2026: Portaria Interministerial MPS/MF nº 13, de 09/01/2026.
- IRRF: Lei 15.191/2025 (tabela) e Lei 15.270/2025 (redução a partir de 2026).
- Simples Nacional: LC 123/2006, art. 18 e Anexos III e V. Reforma tributária: LC 214/2025.
- MEI: LC 238/2026.

## Rodar

```bash
npm install
npm run dev     # desenvolvimento
npm test        # testes
npm run build   # build de produção (Vercel detecta Vite sozinha)
```

É uma estimativa. Para decidir, confirme os números com um contador.
