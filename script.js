let inventario = JSON.parse(localStorage.getItem('sst_inventario')) || [];
const tabela = document.getElementById('tabelaRiscos');

// --- 1. SALVAMENTO AUTOMÁTICO DOS DADOS DA EMPRESA E TÉCNICO ---
['empresa', 'cnpj', 'grauRisco', 'responsavel'].forEach(id => {
  const el = document.getElementById(id);
  if (!el) return;
  const salvo = localStorage.getItem('sst_' + id);
  if (salvo) el.value = salvo;
  el.addEventListener('input', () => {
    localStorage.setItem('sst_' + id, el.value);
    atualizarAssinatura();
  });
});

// --- 2. SISTEMA DE HISTÓRICO E SUGESTÕES AUTOMÁTICAS (AUTOCOMPLETE) ---
let historicoCampos = JSON.parse(localStorage.getItem('sst_historico_campos')) || {
  setor: [],
  cargo: [],
  agente: [],
  epi: [],
  epc: []
};

const mapaCampos = {
  setor: '.input-setor',
  cargo: '.input-cargo',
  agente: '.agente-risco',
  epi: '.epi-risco',
  epc: '.epc-risco'
};

function inicializarSugestoes() {
  Object.keys(mapaCampos).forEach(chave => {
    const idLista = 'hist-' + chave;
    let datalist = document.getElementById(idLista);

    if (!datalist) {
      datalist = document.createElement('datalist');
      datalist.id = idLista;
      document.body.appendChild(datalist);
    }

    document.querySelectorAll(mapaCampos[chave]).forEach(input => {
      input.setAttribute('list', idLista);
    });
  });

  atualizarSugestoesNaTela();
}

function atualizarSugestoesNaTela() {
  Object.keys(historicoCampos).forEach(chave => {
    const datalist = document.getElementById('hist-' + chave);
    if (!datalist) return;
    datalist.innerHTML = '';
    historicoCampos[chave].forEach(valor => {
      const option = document.createElement('option');
      option.value = valor;
      datalist.appendChild(option);
    });
  });
}

function salvarNoHistorico(chave, listaValores) {
  if (!historicoCampos[chave]) historicoCampos[chave] = [];
  listaValores.forEach(val => {
    const jaExiste = historicoCampos[chave].some(item => item.toLowerCase() === val.toLowerCase());
    if (val && !jaExiste) {
      historicoCampos[chave].push(val);
    }
  });
  localStorage.setItem('sst_historico_campos', JSON.stringify(historicoCampos));
  atualizarSugestoesNaTela();
}

// --- 3. DUPLICAÇÃO DE CAMPOS E BLOCOS ---
function duplicarLinha(botao) {
  const linhaAtual = botao.closest('.linha-campo');
  const grupoContainer = botao.closest('.grupo-duplicavel');
  const novaLinha = linhaAtual.cloneNode(true);

  const input = novaLinha.querySelector('input');
  if (input) input.value = '';

  const btnRemAntigo = novaLinha.querySelector('.btn-rem-linha');
  if (btnRemAntigo) btnRemAntigo.remove();

  const btnRemover = document.createElement('button');
  btnRemover.type = 'button';
  btnRemover.className = 'btn-rem-linha';
  btnRemover.textContent = '✕';
  btnRemover.title = 'Remover este campo';
  btnRemover.onclick = () => novaLinha.remove();
  novaLinha.appendChild(btnRemover);

  grupoContainer.appendChild(novaLinha);
  if (input) input.focus();
}

function toggleEPC(botao) {
  const container = botao.parentElement;
  const campoEPC = container.querySelector('.epc-campo');

  if (campoEPC.style.display === 'none') {
    campoEPC.style.display = 'block';
    botao.textContent = '− Remover EPC';
  } else {
    campoEPC.style.display = 'none';
    resetarGrupoDuplicavel(campoEPC.querySelector('.grupo-duplicavel'));
    botao.textContent = '+ Adicionar EPC';
  }
}

function resetarGrupoDuplicavel(grupo) {
  if (!grupo) return;
  while (grupo.children.length > 1) {
    grupo.removeChild(grupo.lastChild);
  }
  const input = grupo.querySelector('input');
  if (input) input.value = '';
  const select = grupo.querySelector('select');
  if (select) select.selectedIndex = 0;
}

function adicionarBlocoRisco() {
  const lista = document.getElementById('lista-riscos-cargo');
  const primeiroBloco = lista.querySelector('.bloco-risco');
  const novoBloco = primeiroBloco.cloneNode(true);

  novoBloco.querySelectorAll('.grupo-duplicavel').forEach(resetarGrupoDuplicavel);

  const campoEPC = novoBloco.querySelector('.epc-campo');
  const btnEPC = novoBloco.querySelector('.btn-epc');
  campoEPC.style.display = 'none';
  btnEPC.textContent = '+ Adicionar EPC';

  const btnRemover = document.createElement('button');
  btnRemover.type = 'button';
  btnRemover.textContent = 'Remover este bloco de risco';
  btnRemover.style.cssText = 'background: transparent; color: #f87171; border: none; font-size: 0.85rem; cursor: pointer; margin-top: 0.75rem; text-decoration: underline;';
  btnRemover.onclick = () => novoBloco.remove();
  novoBloco.appendChild(btnRemover);

  lista.appendChild(novoBloco);
}

// --- 4. INCLUSÃO NO LAUDO E RENDERIZAÇÃO DA MATRIZ ---
function coletarValores(container, seletor) {
  return Array.from(container.querySelectorAll(seletor))
    .map(el => el.value.trim())
    .filter(val => val !== '');
}

function incluirNoLaudo() {
  const setores = coletarValores(document, '.input-setor');
  const cargos = coletarValores(document, '.input-cargo');

  if (setores.length === 0 || cargos.length === 0) {
    alert('Preencha pelo menos um Setor e um Cargo antes de incluir no laudo.');
    return;
  }

  // Salva Setor e Cargo no histórico de sugestões
  salvarNoHistorico('setor', setores);
  salvarNoHistorico('cargo', cargos);

  const setorTexto = setores.join(' / ');
  const cargoTexto = cargos.join(' / ');

  const blocos = document.querySelectorAll('#lista-riscos-cargo .bloco-risco');
  let adicionouAlgum = false;
  let contador = 0;

  blocos.forEach((bloco) => {
    const grupos = coletarValores(bloco, '.grupo-risco');
    const agentes = coletarValores(bloco, '.agente-risco');
    const niveis = coletarValores(bloco, '.nivel-risco');
    const epis = coletarValores(bloco, '.epi-risco');
    const epcs = coletarValores(bloco, '.epc-risco');

    if (agentes.length === 0) return;

    // Salva Agentes, EPIs e EPCs no histórico de sugestões
    salvarNoHistorico('agente', agentes);
    salvarNoHistorico('epi', epis);
    salvarNoHistorico('epc', epcs);

    const medidas = [];
    if (epis.length > 0) medidas.push(`<strong>EPI:</strong> ${epis.join(', ')}`);
    if (epcs.length > 0) medidas.push(`<strong>EPC:</strong> ${epcs.join(', ')}`);
    const controleFinal = medidas.length > 0 ? medidas.join(' • ') : 'Não informado';

    agentes.forEach((agente, idx) => {
      const grupoAtual = grupos[idx] || grupos[grupos.length - 1] || 'Físico';
      const nivelAtual = niveis[idx] || niveis[niveis.length - 1] || 'Média';

      inventario.push({
        id: Date.now() + contador++,
        setor: setorTexto,
        cargo: cargoTexto,
        tipo: grupoAtual,
        agente: agente,
        severidade: nivelAtual,
        controle: controleFinal,
        temProtecao: medidas.length > 0
      });
      adicionouAlgum = true;
    });
  });

  if (!adicionouAlgum) {
    alert('Informe pelo menos um Agente Nocivo & Intensidade.');
    return;
  }

  salvarERenderizar();

  // Reseta o formulário mantendo apenas 1 bloco limpo
  document.querySelectorAll('.grupo-duplicavel').forEach(resetarGrupoDuplicavel);

  const lista = document.getElementById('lista-riscos-cargo');
  while (lista.children.length > 1) {
    lista.removeChild(lista.lastChild);
  }
  const primeiro = lista.querySelector('.bloco-risco');
  primeiro.querySelector('.epc-campo').style.display = 'none';
  primeiro.querySelector('.btn-epc').textContent = '+ Adicionar EPC';
}

function removerItem(id) {
  inventario = inventario.filter(item => item.id !== id);
  salvarERenderizar();
}

function limparInventario() {
  if (confirm('Deseja apagar todos os riscos lançados neste laudo?')) {
    inventario = [];
    salvarERenderizar();
  }
}

function salvarERenderizar() {
  localStorage.setItem('sst_inventario', JSON.stringify(inventario));
  renderizar();
}

function atualizarAssinatura() {
  const respEl = document.getElementById('responsavel');
  const assEl = document.getElementById('assinaturaTexto');
  const dataEl = document.getElementById('dataEmissao');

  if (respEl && assEl) {
    const resp = respEl.value.trim();
    assEl.textContent = resp || 'Técnico em Segurança do Trabalho • Reg. MTE: ____________';
  }
  if (dataEl) {
    dataEl.textContent = 'Emitido em: ' + new Date().toLocaleDateString('pt-BR');
  }
}

function renderizar() {
  tabela.innerHTML = '';

  if (inventario.length === 0) {
    tabela.innerHTML = '<tr><td colspan="7" style="text-align:center; color:#94a3b8;">Nenhum agente de risco cadastrado ainda. Utilize o formulário acima.</td></tr>';
  }

  inventario.forEach(item => {
    const classeSev = item.severidade === 'Alta' ? 'sev-alta' : item.severidade === 'Média' ? 'sev-media' : 'sev-baixa';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${item.setor}</strong></td>
      <td>${item.cargo || '-'}</td>
      <td>${item.tipo}</td>
      <td>${item.agente}</td>
      <td><span class="badge ${classeSev}">${item.severidade}</span></td>
      <td>${item.controle || item.epi || 'Não informado'}</td>
      <td class="no-print"><button class="btn-del" onclick="removerItem(${item.id})">Excluir</button></td>
    `;
    tabela.appendChild(tr);
  });

  document.getElementById('kpiTotal').textContent = inventario.length;
  document.getElementById('kpiAlta').textContent = inventario.filter(i => i.severidade === 'Alta').length;
  document.getElementById('kpiMedia').textContent = inventario.filter(i => i.severidade === 'Média').length;
  document.getElementById('kpiEpi').textContent = inventario.filter(i => i.temProtecao || (i.epi && i.epi !== 'Não informado')).length;

  atualizarAssinatura();
}

// Inicializa o sistema ao carregar a página
inicializarSugestoes();
renderizar();
