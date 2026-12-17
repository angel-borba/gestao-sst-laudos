let inventario = JSON.parse(localStorage.getItem('sst_inventario')) || [];

const tabela = document.getElementById('tabelaRiscos');

// Salva automaticamente os dados da empresa e do técnico responsável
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

// Abre ou fecha o campo de EPC dentro de um bloco de risco
function toggleEPC(botao) {
  const container = botao.parentElement;
  const campoEPC = container.querySelector('.epc-campo');
  const inputEPC = container.querySelector('.epc-risco');

  if (campoEPC.style.display === 'none') {
    campoEPC.style.display = 'block';
    botao.textContent = '− Remover EPC';
    inputEPC.focus();
  } else {
    campoEPC.style.display = 'none';
    inputEPC.value = '';
    botao.textContent = '+ Adicionar EPC';
  }
}

// Clona um novo bloco de risco para o mesmo Setor/Cargo
function adicionarBlocoRisco() {
  const lista = document.getElementById('lista-riscos-cargo');
  const primeiroBloco = lista.querySelector('.bloco-risco');
  const novoBloco = primeiroBloco.cloneNode(true);

  novoBloco.querySelector('.agente-risco').value = '';
  novoBloco.querySelector('.epi-risco').value = '';

  const campoEPC = novoBloco.querySelector('.epc-campo');
  const btnEPC = novoBloco.querySelector('.btn-epc');
  campoEPC.style.display = 'none';
  novoBloco.querySelector('.epc-risco').value = '';
  btnEPC.textContent = '+ Adicionar EPC';

  // Adiciona botão para remover o bloco extra caso necessário
  const btnRemover = document.createElement('button');
  btnRemover.type = 'button';
  btnRemover.textContent = 'Remover este grupo de risco';
  btnRemover.style.cssText = 'background: transparent; color: #f87171; border: none; font-size: 0.85rem; cursor: pointer; margin-top: 0.75rem; text-decoration: underline;';
  btnRemover.onclick = () => novoBloco.remove();
  novoBloco.appendChild(btnRemover);

  lista.appendChild(novoBloco);
}

// Inclui todos os blocos preenchidos na matriz e salva no navegador
function incluirNoLaudo() {
  const setor = document.getElementById('setor').value.trim();
  const cargo = document.getElementById('cargo').value.trim();

  if (!setor || !cargo) {
    alert('Preencha o Setor e o Cargo antes de incluir no laudo.');
    return;
  }

  const blocos = document.querySelectorAll('#lista-riscos-cargo .bloco-risco');
  let adicionouAlgum = false;

  blocos.forEach((bloco, index) => {
    const tipo = bloco.querySelector('.grupo-risco').value;
    const agente = bloco.querySelector('.agente-risco').value.trim();
    const severidade = bloco.querySelector('.nivel-risco').value;
    const epi = bloco.querySelector('.epi-risco').value.trim();
    const epc = bloco.querySelector('.epc-risco').value.trim();

    if (!agente) return;

    const medidas = [];
    if (epi) medidas.push(`<strong>EPI:</strong> ${epi}`);
    if (epc) medidas.push(`<strong>EPC:</strong> ${epc}`);
    const controleFinal = medidas.length > 0 ? medidas.join(' • ') : 'Não informado';

    inventario.push({
      id: Date.now() + index,
      setor,
      cargo,
      tipo,
      agente,
      severidade,
      controle: controleFinal,
      temProtecao: medidas.length > 0
    });

    adicionouAlgum = true;
  });

  if (!adicionouAlgum) {
    alert('Informe pelo menos um Agente Nocivo & Intensidade.');
    return;
  }

  salvarERenderizar();

  // Limpa o formulário e deixa apenas 1 bloco vazio
  document.getElementById('setor').value = '';
  document.getElementById('cargo').value = '';
  const lista = document.getElementById('lista-riscos-cargo');
  while (lista.children.length > 1) {
    lista.removeChild(lista.lastChild);
  }
  const primeiro = lista.querySelector('.bloco-risco');
  primeiro.querySelector('.agente-risco').value = '';
  primeiro.querySelector('.epi-risco').value = '';
  primeiro.querySelector('.epc-risco').value = '';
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

renderizar();
