let inventario = JSON.parse(localStorage.getItem('sst_inventario')) || [];

const form = document.getElementById('formRisco');
const tabela = document.getElementById('tabelaRiscos');

['empresa', 'cnpj', 'grauRisco', 'responsavel'].forEach(id => {
  const el = document.getElementById(id);
  const salvo = localStorage.getItem('sst_' + id);
  if (salvo) el.value = salvo;
  el.addEventListener('input', () => {
    localStorage.setItem('sst_' + id, el.value);
    atualizarAssinatura();
  });
});

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const novoItem = {
    id: Date.now(),
    setor: document.getElementById('setor').value.trim(),
    tipo: document.getElementById('tipoRisco').value,
    agente: document.getElementById('agente').value.trim(),
    severidade: document.getElementById('severidade').value,
    epi: document.getElementById('epi').value.trim() || 'Não informado'
  };

  inventario.push(novoItem);
  salvarERenderizar();
  form.reset();
});

function removerItem(id) {
  inventario = inventario.filter(item => item.id !== id);
  salvarERenderizar();
}

function limparTudo() {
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
  const resp = document.getElementById('responsavel').value.trim();
  document.getElementById('assinaturaTexto').textContent =
    resp || 'Técnico em Segurança do Trabalho • Reg. MTE: ____________';
  document.getElementById('dataEmissao').textContent =
    'Emitido em: ' + new Date().toLocaleDateString('pt-BR');
}

function renderizar() {
  tabela.innerHTML = '';

  if (inventario.length === 0) {
    tabela.innerHTML = '<tr><td colspan="6" style="text-align:center; color:#94a3b8;">Nenhum agente de risco cadastrado ainda. Utilize o formulário acima.</td></tr>';
  }

  inventario.forEach(item => {
    const classeSev = item.severidade === 'Alta' ? 'sev-alta' : item.severidade === 'Média' ? 'sev-media' : 'sev-baixa';

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${item.setor}</strong></td>
      <td>${item.tipo}</td>
      <td>${item.agente}</td>
      <td><span class="badge ${classeSev}">${item.severidade}</span></td>
      <td>${item.epi}</td>
      <td class="no-print"><button class="btn-del" onclick="removerItem(${item.id})">Excluir</button></td>
    `;
    tabela.appendChild(tr);
  });

  document.getElementById('kpiTotal').textContent = inventario.length;
  document.getElementById('kpiAlta').textContent = inventario.filter(i => i.severidade === 'Alta').length;
  document.getElementById('kpiMedia').textContent = inventario.filter(i => i.severidade === 'Média').length;
  document.getElementById('kpiEpi').textContent = inventario.filter(i => i.epi !== 'Não informado').length;

  atualizarAssinatura();
}

renderizar();
