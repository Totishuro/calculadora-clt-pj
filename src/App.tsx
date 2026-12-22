import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { calcularClt, calcularPj, faturamentoEquivalente, VIGENCIA, MEI_LIMITE_ANUAL } from './calc';
import { lerDaUrl, paraUrl, type Estado } from './estado';
import { lerNumero, mostrarNumero } from './numero';

const PORTFOLIO = 'https://leoasjrportifolio.vercel.app';

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const brl2 = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (v: number) => `${(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

function CampoValor(props: { rotulo: string; valor: number; onChange: (v: number) => void; dica?: string; erro?: string; destaque?: boolean }) {
  const { rotulo, valor, onChange, dica, erro, destaque } = props;
  const id = useId();
  // Enquanto a pessoa digita, o campo guarda o texto dela; ao sair, volta formatado.
  const [texto, setTexto] = useState<string | null>(null);
  return (
    <div className={`campo${erro ? ' invalido' : ''}${destaque ? ' destaque' : ''}`}>
      <label className="rotulo" htmlFor={id}>{rotulo}</label>
      <span className="entrada">
        <span className="prefixo" aria-hidden="true">R$</span>
        <input
          id={id} type="text" inputMode="decimal" autoComplete="off"
          value={texto ?? mostrarNumero(valor)}
          onFocus={(ev) => ev.target.select()}
          onChange={(ev) => { setTexto(ev.target.value); onChange(lerNumero(ev.target.value)); }}
          onBlur={() => setTexto(null)}
          onKeyDown={(ev) => { if (ev.key === 'Enter') ev.currentTarget.blur(); }}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro || dica ? `${id}-ajuda` : undefined}
        />
      </span>
      {(erro || dica) && <span id={`${id}-ajuda`} className={erro ? 'erro' : 'dica'}>{erro ?? dica}</span>}
    </div>
  );
}

function CampoQuantidade(props: { rotulo: string; valor: number; min: number; max: number; onChange: (v: number) => void; dica?: string }) {
  const { rotulo, valor, min, max, onChange, dica } = props;
  return (
    <div className="campo linha-campo" role="group" aria-label={rotulo}>
      <span>
        <span className="rotulo">{rotulo}</span>
        {dica && <span className="dica">{dica}</span>}
      </span>
      <span className="quantidade">
        <button type="button" onClick={() => onChange(valor - 1)} disabled={valor <= min} aria-label={`Diminuir ${rotulo.toLowerCase()}`}>−</button>
        <output>{valor}</output>
        <button type="button" onClick={() => onChange(valor + 1)} disabled={valor >= max} aria-label={`Aumentar ${rotulo.toLowerCase()}`}>+</button>
      </span>
    </div>
  );
}

function Linha({ nome, valor, tipo }: { nome: string; valor: number; tipo?: 'desconto' | 'total' }) {
  return (
    <tr className={tipo === 'desconto' && valor <= 0 ? undefined : tipo}>
      <th scope="row">{nome}</th>
      <td>{tipo === 'desconto' && valor > 0 ? `− ${brl2(valor)}` : brl2(valor)}</td>
    </tr>
  );
}

function Tabela({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <table>
      <caption>{titulo}</caption>
      <tbody>{children}</tbody>
    </table>
  );
}

export default function App() {
  const [e, setE] = useState<Estado>(() => lerDaUrl(window.location.search));
  const [copiado, setCopiado] = useState(false);
  const [resultadoVisivel, setResultadoVisivel] = useState(true);
  const resultado = useRef<HTMLElement>(null);
  const set = <K extends keyof Estado>(k: K) => (v: Estado[K]) => setE((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    window.history.replaceState(null, '', paraUrl(e) + window.location.hash);
  }, [e]);

  // No celular o resultado fica abaixo dos campos; a barra do rodapé mostra o resumo até ele aparecer.
  useEffect(() => {
    if (!resultado.current || !('IntersectionObserver' in window)) return;
    const o = new IntersectionObserver(([x]) => setResultadoVisivel(x.isIntersecting || x.boundingClientRect.top < 0), { rootMargin: '0px 0px -96px 0px' });
    o.observe(resultado.current);
    return () => o.disconnect();
  }, []);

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
  const largura = (v: number) => `${(Math.max(v, 0) / maior) * 100}%`;

  // Partes do ano, só para mostrar de onde vem cada total.
  const cltDinheiro = clt.totalAnual - clt.fgtsAnual - clt.beneficiosAnuais;
  const pjFaturado = e.faturamento * e.meses;
  const pjCustos = (e.contador + e.custos) * 12;
  const pjImpostos = pjFaturado - pjCustos - pj.totalAnual;

  async function compartilhar() {
    const url = window.location.href;
    const texto = 'Calculadora CLT x PJ 2027: veja quanto você precisa faturar como PJ para empatar com o CLT.';
    if (navigator.share) {
      try { await navigator.share({ title: 'Calculadora CLT x PJ', text: texto, url }); return; } catch { /* cancelado */ }
    }
    try { await navigator.clipboard.writeText(url); } catch { return; }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <>
      <header className="barra-topo">
        <div className="largura">
          <a className="marca" href="#topo">CLT <span>x</span> PJ</a>
          <nav aria-label="Seções">
            <a href="#detalhes">Detalhes</a>
            <a href="#como-funciona">Como funciona</a>
          </nav>
        </div>
      </header>

      <main className="largura" id="topo">
        <div className="abertura">
          <h1>Calculadora CLT x PJ 2027</h1>
          <p>Quanto sobra em cada modelo depois de imposto, 13º, férias e FGTS. Mude os valores e o resultado acompanha.</p>
        </div>

        <div className="grade">
          <div className="formulario">
            <section aria-labelledby="t-clt" className="lado clt">
              <h2 id="t-clt">CLT</h2>
              <CampoValor destaque rotulo="Salário bruto mensal" valor={e.salario} onChange={set('salario')} erro={faltaSalario ? 'Informe um salário maior que zero.' : undefined} />
              <CampoValor rotulo="Benefícios por mês" valor={e.beneficios} onChange={set('beneficios')} dica="VR, VA, plano de saúde e auxílios pagos pela empresa." />
              <CampoValor rotulo="PLR ou bônus por ano (líquido)" valor={e.plr} onChange={set('plr')} />
              <CampoQuantidade rotulo="Dependentes no IR" dica="Vale para o CLT e para o PJ." valor={e.dependentes} min={0} max={20} onChange={set('dependentes')} />
              <label className="linha-campo check">
                <span className="rotulo">Contar o FGTS como ganho</span>
                <input type="checkbox" checked={e.fgts} onChange={(ev) => set('fgts')(ev.target.checked)} />
              </label>
            </section>

            <section aria-labelledby="t-pj" className="lado pj">
              <h2 id="t-pj">PJ</h2>
              <CampoValor destaque rotulo="Faturamento mensal" valor={e.faturamento} onChange={set('faturamento')} erro={faltaFaturamento ? 'Informe um faturamento maior que zero.' : undefined} />
              <fieldset className="campo">
                <legend className="rotulo">Regime</legend>
                <div className="opcoes">
                  <label><input type="radio" name="regime" checked={e.regime === 'simples'} onChange={() => set('regime')('simples')} /><span>Simples Nacional</span></label>
                  <label><input type="radio" name="regime" checked={e.regime === 'mei'} onChange={() => set('regime')('mei')} /><span>MEI</span></label>
                </div>
              </fieldset>
              {e.regime === 'simples' && (
                <div className="campo">
                  <label className="rotulo" htmlFor="prolabore">Pró-labore</label>
                  <select id="prolabore" value={e.proLabore} onChange={(ev) => set('proLabore')(ev.target.value as Estado['proLabore'])}>
                    <option value="auto">Automático (o que der mais)</option>
                    <option value="fatorR">28% do faturamento (Anexo III)</option>
                    <option value="minimo">Salário mínimo (Anexo V)</option>
                  </select>
                </div>
              )}
              <CampoValor rotulo="Contador por mês" valor={e.contador} onChange={set('contador')} />
              <CampoValor rotulo="Outros gastos como PJ" valor={e.custos} onChange={set('custos')} dica="Equipamento, internet, coworking. Não repita plano de saúde e VR: eles já contam do lado CLT." />
              <CampoQuantidade rotulo="Meses faturados no ano" dica="Use 11 se for tirar um mês sem receber." valor={e.meses} min={1} max={12} onChange={set('meses')} />
            </section>
          </div>

          <section className="resultado" id="resultado" ref={resultado} aria-live="polite" aria-label="Resultado">
            {incompleto ? (
              <p className="falta">Para comparar, preencha {faltando.join(' e ')}. Com valor zero o cálculo não faz sentido.</p>
            ) : (
              <>
                <p className="veredito">
                  {vencedor === 'empate' ? 'Os dois empatam.' : <>No {vencedor} sobra <strong>{brl(Math.abs(diff))}</strong> a mais por ano.</>}
                </p>

                <div className="comparacao">
                  <div>
                    <p><span>CLT</span><b>{brl(clt.totalAnual)}</b></p>
                    <div className="trilho">
                      <i className="cor-clt" style={{ width: largura(cltDinheiro) }} />
                      <i className="cor-fgts" style={{ width: largura(clt.fgtsAnual) }} />
                      <i className="cor-beneficios" style={{ width: largura(clt.beneficiosAnuais) }} />
                    </div>
                    <ul className="legenda">
                      <li><i className="cor-clt" />Dinheiro {brl(cltDinheiro)}</li>
                      {clt.fgtsAnual > 0 && <li><i className="cor-fgts" />FGTS {brl(clt.fgtsAnual)}</li>}
                      {clt.beneficiosAnuais > 0 && <li><i className="cor-beneficios" />Benefícios {brl(clt.beneficiosAnuais)}</li>}
                    </ul>
                  </div>
                  <div>
                    <p><span>PJ</span><b>{brl(pj.totalAnual)}</b></p>
                    <div className="trilho"><i className="cor-pj" style={{ width: largura(pj.totalAnual) }} /></div>
                    <ul className="legenda"><li><i className="cor-pj" />Dinheiro, já sem imposto, contador e outros gastos</li></ul>
                  </div>
                </div>

                <div className="equivalente">
                  <p>Para empatar com esse CLT, o PJ precisa faturar</p>
                  <p><strong>{brl(equivalente)}</strong> por mês</p>
                  <p className="dica">{(equivalente / Math.max(e.salario, 1)).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} vezes o salário bruto.</p>
                </div>

                {pj.avisos.map((a) => <p key={a} className="aviso">{a}</p>)}
                <button type="button" className="compartilhar" onClick={compartilhar}>{copiado ? 'Link copiado' : 'Compartilhar este cálculo'}</button>
                <p className="dica">O link abre com os seus números. INSS e salário mínimo ainda são os de 2026.</p>
              </>
            )}
          </section>
        </div>

        <section id="detalhes" className="secao">
          <h2>De onde vem cada total</h2>
          <div className="detalhes">
            <div className="lado clt">
              <h3>CLT</h3>
              {faltaSalario ? <p className="falta">Preencha o salário para ver o detalhe.</p> : <>
                <Tabela titulo="Por mês">
                  <Linha nome="Salário bruto" valor={e.salario} />
                  <Linha nome="INSS" valor={clt.inssMensal} tipo="desconto" />
                  <Linha nome="IR" valor={clt.irrfMensal} tipo="desconto" />
                  <Linha nome="Líquido por mês" valor={clt.liquidoMensal} tipo="total" />
                </Tabela>
                <Tabela titulo="No ano">
                  <Linha nome="11 salários líquidos" valor={clt.liquidoMensal * 11} />
                  <Linha nome="Mês de férias, com 1/3" valor={clt.liquidoFerias} />
                  <Linha nome="13º líquido" valor={clt.liquido13} />
                  {clt.fgtsAnual > 0 && <Linha nome="FGTS" valor={clt.fgtsAnual} />}
                  {clt.beneficiosAnuais > 0 && <Linha nome="Benefícios" valor={clt.beneficiosAnuais} />}
                  {clt.plr > 0 && <Linha nome="PLR ou bônus" valor={clt.plr} />}
                  <Linha nome="Total no ano" valor={clt.totalAnual} tipo="total" />
                  <Linha nome="Média por mês" valor={clt.mediaMensal} />
                </Tabela>
              </>}
            </div>
            <div className="lado pj">
              <h3>PJ</h3>
              {faltaFaturamento ? <p className="falta">Preencha o faturamento para ver o detalhe.</p> : <>
                <Tabela titulo="Por mês faturado">
                  <Linha nome="Faturamento" valor={e.faturamento} />
                  {pj.regime === 'simples' ? <>
                    <Linha nome={`Simples, Anexo ${pj.anexo} (${pct(pj.aliquotaEfetiva)})`} valor={pj.impostoEmpresaMensal} tipo="desconto" />
                    <Linha nome="INSS do pró-labore (11%)" valor={pj.inssMensal} tipo="desconto" />
                    <Linha nome="IR do pró-labore" valor={pj.irrfMensal} tipo="desconto" />
                  </> : <Linha nome="DAS do MEI" valor={pj.impostoEmpresaMensal} tipo="desconto" />}
                  <Linha nome="Contador e outros gastos" valor={e.contador + e.custos} tipo="desconto" />
                  <Linha nome="Líquido por mês" valor={pj.liquidoMensal} tipo="total" />
                </Tabela>
                {pj.regime === 'simples' && <p className="dica">Pró-labore de {brl2(pj.proLabore)}, {pct(pj.fatorR)} do faturamento (Fator R).</p>}
                <Tabela titulo="No ano">
                  <Linha nome={e.meses === 1 ? '1 mês faturado' : `${e.meses} meses faturados`} valor={pjFaturado} />
                  <Linha nome="Impostos e INSS" valor={pjImpostos} tipo="desconto" />
                  <Linha nome="Contador e outros gastos, 12 meses" valor={pjCustos} tipo="desconto" />
                  <Linha nome="Total no ano" valor={pj.totalAnual} tipo="total" />
                  <Linha nome="Média por mês" valor={pj.mediaMensal} />
                </Tabela>
              </>}
            </div>
          </div>
        </section>

        <section id="como-funciona" className="secao">
          <h2>Como o cálculo funciona</h2>
          <dl>
            <div><dt>Vigência</dt><dd>{VIGENCIA}. Quando sair a tabela nova, a calculadora é atualizada.</dd></div>
            <div><dt>INSS do CLT</dt><dd>Portaria Interministerial MPS/MF nº 13/2026, com teto de R$ 8.475,55.</dd></div>
            <div><dt>Imposto de renda</dt><dd>Tabela mensal com a redução da Lei 15.270/2025: isento até R$ 5 mil, redução parcial até R$ 7.350.</dd></div>
            <div><dt>Simples Nacional</dt><dd>Anexos III e V da LC 123/2006, com Fator R de 28%. Em 2027 a CBS e o IBS entram no DAS no lugar do PIS, Cofins, ICMS e ISS, sem mudar a alíquota total.</dd></div>
            <div><dt>MEI</dt><dd>Limite de {brl(MEI_LIMITE_ANUAL)} por ano em 2027 (LC 238/2026). Atividades intelectuais, como desenvolvimento e consultoria, não podem ser MEI.</dd></div>
            <div><dt>Benefícios</dt><dd>Contam uma vez, como ganho do CLT. No PJ, plano de saúde e alimentação saem do dinheiro que sobra.</dd></div>
            <div><dt>Lucro do PJ</dt><dd>Isento até R$ 50 mil por mês.</dd></div>
            <div><dt>Fora do cálculo</dt><dd>Seguro-desemprego, multa de 40% do FGTS e aposentadoria.</dd></div>
          </dl>
          <p className="estimativa">É uma estimativa. Para decidir, confirme os números com um contador.</p>
        </section>

        <footer className="rodape">
          <p>Feito por Leonardo Alves, analista de negócios e automação. <a href={PORTFOLIO} target="_blank" rel="noopener">Ver outros projetos</a></p>
        </footer>
      </main>

      {!resultadoVisivel && (
        <a className="resumo-fixo" href="#resultado">
          {incompleto ? <span>Preencha salário e faturamento para comparar</span> : <>
            <span>{vencedor === 'empate' ? 'Os dois empatam' : <>{vencedor} sobra <b>{brl(Math.abs(diff))}</b> a mais por ano</>}</span>
            <span>Empata faturando <b>{brl(equivalente)}</b> por mês</span>
          </>}
        </a>
      )}
    </>
  );
}
