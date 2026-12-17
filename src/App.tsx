import { useEffect, useMemo, useState } from 'react';
import { calcularClt, calcularPj, faturamentoEquivalente, VIGENCIA, MEI_LIMITE_ANUAL } from './calc';
import { lerDaUrl, paraUrl, type Estado } from './estado';

const PORTFOLIO = 'https://leoasjrportifolio.vercel.app';

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const brl2 = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (v: number) => `${(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

function CampoValor(props: { rotulo: string; valor: number; onChange: (v: number) => void; dica?: string; passo?: number; prefixo?: string; erro?: string }) {
  const { rotulo, valor, onChange, dica, passo = 100, prefixo = 'R$', erro } = props;
  return (
    <label className={erro ? 'campo invalido' : 'campo'}>
      <span className="rotulo">{rotulo}</span>
      <span className="entrada">
        {prefixo && <span className="prefixo">{prefixo}</span>}
        <input
          type="number" inputMode="decimal" min={0} step={passo}
          value={Number.isFinite(valor) ? valor : ''}
          onChange={(ev) => onChange(Math.max(0, Number(ev.target.value) || 0))}
          aria-invalid={erro ? true : undefined}
        />
      </span>
      {erro && <span className="erro">{erro}</span>}
      {dica && <span className="dica">{dica}</span>}
    </label>
  );
}

function Linha({ nome, valor, negativo }: { nome: string; valor: string; negativo?: boolean }) {
  return (
    <div className="linha">
      <span>{nome}</span>
      <span className={negativo ? 'neg' : ''}>{valor}</span>
    </div>
  );
}

export default function App() {
  const [e, setE] = useState<Estado>(() => lerDaUrl(window.location.search));
  const [copiado, setCopiado] = useState(false);
  const set = <K extends keyof Estado>(k: K) => (v: Estado[K]) => setE((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    window.history.replaceState(null, '', paraUrl(e));
  }, [e]);

  const clt = useMemo(() => calcularClt({
    salario: e.salario, dependentes: e.dependentes, beneficiosMensais: e.beneficios,
    plrAnualLiquida: e.plr, contarFgts: e.fgts,
  }), [e]);

  const basePj = {
    mesesFaturados: e.meses, regime: e.regime, modoProLabore: e.proLabore,
    dependentes: e.dependentes, contadorMensal: e.contador, custosMensais: e.custos,
  };
  const pj = useMemo(() => calcularPj({ ...basePj, faturamentoMensal: e.faturamento }), [e]); // eslint-disable-line react-hooks/exhaustive-deps
  const equivalente = useMemo(() => faturamentoEquivalente(clt.totalAnual, basePj), [e, clt.totalAnual]); // eslint-disable-line react-hooks/exhaustive-deps

  const faltaSalario = !(e.salario > 0);
  const faltaFaturamento = !(e.faturamento > 0);
  const faltando = [faltaSalario && 'o salário bruto mensal do CLT', faltaFaturamento && 'o faturamento mensal do PJ'].filter(Boolean) as string[];
  const incompleto = faltando.length > 0;
  const diff = pj.totalAnual - clt.totalAnual;
  const maior = Math.max(clt.totalAnual, pj.totalAnual, 1);
  const vencedor = Math.abs(diff) < 1 ? 'empate' : diff > 0 ? 'PJ' : 'CLT';

  async function compartilhar() {
    const url = window.location.href;
    const texto = 'Calculadora CLT x PJ 2027: veja quanto você precisa faturar como PJ para empatar com o CLT.';
    if (navigator.share) {
      try { await navigator.share({ title: 'Calculadora CLT x PJ', text: texto, url }); return; } catch { /* cancelado */ }
    }
    await navigator.clipboard?.writeText(url);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div className="pagina">
      <aside className="menu" aria-label="Menu">
        <div className="marca">CLT <span>x</span> PJ <small>2027</small></div>
        <nav>
          <a href="#calcular">Calcular</a>
          <a href="#resultado">Resultado</a>
          <a href="#detalhes">Detalhes</a>
          <a href="#como-funciona">Como funciona</a>
        </nav>
        <button className="menu-compartilhar" onClick={compartilhar}>{copiado ? 'Link copiado' : 'Compartilhar'}</button>
        <a className="menu-rodape" href={PORTFOLIO} target="_blank" rel="noopener">Outros projetos do Leonardo</a>
      </aside>
      <div className="conteudo">
      <header className="topo">
        <h1>Calculadora CLT x PJ <span className="ano">2027</span></h1>
        <p className="sub">Compare o que sobra no bolso em cada modelo, com INSS, a nova isenção do IR até R$ 5 mil, FGTS, 13º, férias, Simples Nacional e MEI.</p>
      </header>

      <main className="grade" id="calcular">
        <section className="cartao bloco-clt">
          <h2>CLT</h2>
          <CampoValor rotulo="Salário bruto mensal" valor={e.salario} onChange={set('salario')} erro={faltaSalario ? 'Informe um salário maior que zero.' : undefined} />
          <CampoValor rotulo="Benefícios por mês" valor={e.beneficios} onChange={set('beneficios')} dica="VR, VA, plano de saúde e auxílios pagos pela empresa." />
          <CampoValor rotulo="PLR ou bônus por ano (líquido)" valor={e.plr} onChange={set('plr')} passo={500} />
          <CampoValor rotulo="Dependentes no IR" valor={e.dependentes} onChange={(v) => set('dependentes')(Math.floor(v))} passo={1} prefixo="" />
          <label className="check">
            <input type="checkbox" checked={e.fgts} onChange={(ev) => set('fgts')(ev.target.checked)} />
            Contar o FGTS como ganho
          </label>
        </section>

        <section className="cartao bloco-pj">
          <h2>PJ</h2>
          <CampoValor rotulo="Faturamento mensal" valor={e.faturamento} onChange={set('faturamento')} erro={faltaFaturamento ? 'Informe um faturamento maior que zero.' : undefined} />
          <div className="campo">
            <span className="rotulo">Regime</span>
            <div className="botoes">
              <button className={e.regime === 'simples' ? 'ativo' : ''} onClick={() => set('regime')('simples')}>Simples Nacional</button>
              <button className={e.regime === 'mei' ? 'ativo' : ''} onClick={() => set('regime')('mei')}>MEI</button>
            </div>
          </div>
          {e.regime === 'simples' && (
            <label className="campo">
              <span className="rotulo">Pró-labore</span>
              <select value={e.proLabore} onChange={(ev) => set('proLabore')(ev.target.value as Estado['proLabore'])}>
                <option value="auto">Automático (o que der mais)</option>
                <option value="fatorR">28% do faturamento (Fator R, Anexo III)</option>
                <option value="minimo">Salário mínimo (Anexo V)</option>
              </select>
            </label>
          )}
          <CampoValor rotulo="Contador por mês" valor={e.contador} onChange={set('contador')} passo={50} />
          <CampoValor rotulo="Custos que a empresa pagaria" valor={e.custos} onChange={set('custos')} dica="Plano de saúde, VR e outros que agora saem do seu bolso." />
          <CampoValor rotulo="Meses faturados no ano" valor={e.meses} onChange={(v) => set('meses')(Math.min(12, Math.max(1, Math.floor(v))))} passo={1} prefixo="" dica="Use 11 se for tirar um mês de folga sem receber." />
        </section>

        <section className="cartao resultado" id="resultado" aria-live="polite">
          <h2>Resultado por ano</h2>
          {incompleto ? (
            <p className="falta">Para comparar, preencha {faltando.join(' e ')}. Com valor zero o cálculo não faz sentido.</p>
          ) : (
            <>
          <p className="veredito">
            {vencedor === 'empate' ? 'Os dois empatam.' : <>No <strong>{vencedor}</strong> sobra <strong>{brl(Math.abs(diff))}</strong> a mais por ano.</>}
          </p>
          <div className="barras">
            <div className="barra"><span className="nome">CLT</span><div className="trilho"><div className="cheio clt" style={{ width: `${(Math.max(clt.totalAnual, 0) / maior) * 100}%` }} /></div><span className="valor">{brl(clt.totalAnual)}</span></div>
            <div className="barra"><span className="nome">PJ</span><div className="trilho"><div className="cheio pj" style={{ width: `${(Math.max(pj.totalAnual, 0) / maior) * 100}%` }} /></div><span className="valor">{brl(pj.totalAnual)}</span></div>
          </div>
          <p className="equivalente">Para empatar com esse CLT, o PJ precisa faturar <strong>{brl(equivalente)}</strong> por mês ({(equivalente / Math.max(e.salario, 1)).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}x o salário).</p>
          {pj.avisos.map((a) => <p key={a} className="aviso">{a}</p>)}
          <button className="compartilhar" onClick={compartilhar}>{copiado ? 'Link copiado' : 'Compartilhar este cálculo'}</button>
            </>
          )}
        </section>

        <section className="cartao detalhe detalhe-clt" id="detalhes">
          <h3>Detalhe CLT</h3>
          {faltaSalario ? <p className="falta">Preencha o salário para ver o detalhe.</p> : <>
          <Linha nome="INSS por mês" valor={brl2(clt.inssMensal)} negativo />
          <Linha nome="IR por mês" valor={brl2(clt.irrfMensal)} negativo />
          <Linha nome="Líquido por mês" valor={brl2(clt.liquidoMensal)} />
          <Linha nome="Mês de férias (com 1/3)" valor={brl2(clt.liquidoFerias)} />
          <Linha nome="13º líquido" valor={brl2(clt.liquido13)} />
          <Linha nome="FGTS no ano" valor={brl2(clt.fgtsAnual)} />
          <Linha nome="Benefícios no ano" valor={brl2(clt.beneficiosAnuais)} />
          <Linha nome="Média por mês" valor={brl2(clt.mediaMensal)} />
          </>}
        </section>

        <section className="cartao detalhe detalhe-pj">
          <h3>Detalhe PJ</h3>
          {faltaFaturamento ? <p className="falta">Preencha o faturamento para ver o detalhe.</p> : <>
          {pj.regime === 'simples' ? (
            <>
              <Linha nome={`Simples, Anexo ${pj.anexo} (${pct(pj.aliquotaEfetiva)})`} valor={brl2(pj.impostoEmpresaMensal)} negativo />
              <Linha nome={`Pró-labore (Fator R ${pct(pj.fatorR)})`} valor={brl2(pj.proLabore)} />
              <Linha nome="INSS do pró-labore (11%)" valor={brl2(pj.inssMensal)} negativo />
              <Linha nome="IR do pró-labore" valor={brl2(pj.irrfMensal)} negativo />
            </>
          ) : (
            <Linha nome="DAS do MEI" valor={brl2(pj.impostoEmpresaMensal)} negativo />
          )}
          <Linha nome="Contador e custos" valor={brl2(e.contador + e.custos)} negativo />
          <Linha nome="Líquido por mês faturado" valor={brl2(pj.liquidoMensal)} />
          <Linha nome="Média por mês" valor={brl2(pj.mediaMensal)} />
          </>}
        </section>
      </main>

      <section className="notas" id="como-funciona">
        <h3>Como o cálculo funciona</h3>
        <ul>
          <li>{VIGENCIA}. Quando sair a tabela nova, a calculadora é atualizada.</li>
          <li>INSS do empregado 2026 pela Portaria Interministerial MPS/MF nº 13/2026 (teto R$ 8.475,55).</li>
          <li>IR pela tabela mensal com a redução da Lei 15.270/2025: isento até R$ 5 mil, redução parcial até R$ 7.350.</li>
          <li>Simples Nacional pelos Anexos III e V da LC 123/2006, com Fator R de 28%. Em 2027 a CBS e o IBS entram no DAS no lugar do PIS, Cofins, ICMS e ISS, sem mudar a alíquota total.</li>
          <li>MEI com limite de {brl(MEI_LIMITE_ANUAL)} por ano em 2027 (LC 238/2026). Atividades intelectuais, como desenvolvimento e consultoria, não podem ser MEI.</li>
          <li>Lucro distribuído pelo PJ é isento até R$ 50 mil por mês. Não entram no cálculo: seguro-desemprego, multa de 40% do FGTS e aposentadoria.</li>
          <li>É uma estimativa. Para decidir, confirme os números com um contador.</li>
        </ul>
      </section>

      <footer className="rodape">
        Feito por <a href={PORTFOLIO} target="_blank" rel="noopener">Leonardo Alves</a>, analista de negócios e automação.
        <a className="cta" href={PORTFOLIO} target="_blank" rel="noopener">Ver meus outros projetos</a>
      </footer>
      </div>
    </div>
  );
}
