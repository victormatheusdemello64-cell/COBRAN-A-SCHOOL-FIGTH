// CONFIG
let baseUrl = localStorage.getItem('baseUrl') || 'http://localhost:3333';
document.addEventListener('DOMContentLoaded', () => {
    const baseInput = document.getElementById('config-baseurl');
    if (baseInput) {
        baseInput.value = baseUrl;
        baseInput.addEventListener('change', (e) => {
            baseUrl = e.target.value;
            localStorage.setItem('baseUrl', baseUrl);
            carregarAlunos();
        });
    }
});

// UTIL: data local YYYY-MM-DD
function hojeISO() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Tenta buscar da API, se falhar usa localStorage
async function fetchAlunosFromApi() {
    try {
        const res = await fetch(baseUrl + '/alunos', { cache: 'no-store', method: 'GET' });
        if (!res.ok) throw new Error('API não disponível');
        const json = await res.json();
        // garante formato: array de {id,nome,telefone,vencimento,valor,pago}
        return json;
    } catch (err) {
        // fallback
        return JSON.parse(localStorage.getItem('alunos')) || [];
    }
}

async function saveAlunoToApi(aluno) {
    try {
        const res = await fetch(baseUrl + '/alunos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(aluno)
        });
        if (!res.ok) throw new Error('Erro API');
        return await res.json();
    } catch (err) {
        // fallback local
        const list = JSON.parse(localStorage.getItem('alunos')) || [];
        // cria id simples
        aluno.id = Date.now();
        aluno.pago = false;
        list.push(aluno);
        localStorage.setItem('alunos', JSON.stringify(list));
        return aluno;
    }
}

async function updateAlunoToApi(id, dados) {
    try {
        const res = await fetch(baseUrl + `/alunos/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dados)
        });
        if (!res.ok) throw new Error('Erro API');
        return await res.json();
    } catch (err) {
        // fallback local
        const list = JSON.parse(localStorage.getItem('alunos')) || [];
        const idx = list.findIndex(x => String(x.id) === String(id));
        if (idx !== -1) {
            list[idx] = { ...list[idx], ...dados };
            localStorage.setItem('alunos', JSON.stringify(list));
        }
        return list[idx];
    }
}

async function marcarPagoApi(id) {
    try {
        const res = await fetch(baseUrl + `/alunos/${id}/pagar`, { method: 'PUT' });
        if (!res.ok) throw new Error('Erro API');
        return await res.json();
    } catch (err) {
        const list = JSON.parse(localStorage.getItem('alunos')) || [];
        const idx = list.findIndex(x => String(x.id) === String(id));
        if (idx !== -1) {
            list[idx].pago = true;
            localStorage.setItem('alunos', JSON.stringify(list));
        }
        return list[idx];
    }
}

async function deletarAlunoApi(id) {
    try {
        const res = await fetch(baseUrl + `/alunos/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Erro API');
        return true;
    } catch (err) {
        let list = JSON.parse(localStorage.getItem('alunos')) || [];
        list = list.filter(x => String(x.id) !== String(id));
        localStorage.setItem('alunos', JSON.stringify(list));
        return true;
    }
}

// RENDER
async function carregarAlunos() {
    const alunos = await fetchAlunosFromApi();
    state.alunos = alunos;
    renderAlunos();
}

const state = { alunos: [] };

function formatMoney(v) { return Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }

function renderAlunos(filter = '') {
    const lista = document.getElementById('listaAlunos');
    lista.innerHTML = '';
    const hoje = hojeISO();
    let total = 0, pend = 0, valorReceber = 0;
    const vencidos = [], hojeList = [];

    state.alunos.forEach(a => {
        if (!a) return;
        const nome = a.nome || '';
        if (filter && !nome.toLowerCase().includes(filter.toLowerCase()) && !(a.telefone || '').includes(filter)) return;

        const pago = !!a.pago;
        const venc = (a.vencimento || '').slice(0, 10);
        let classe = '';
        if (!pago && venc && venc < hoje) {
            classe = 'vencido';
            vencidos.push(a);
        } else if (!pago && venc === hoje) {
            classe = 'vencendo-hoje';
            hojeList.push(a);
        }

        if (!pago) { pend++; valorReceber += Number(a.valor || 0); }
        total++;

        lista.innerHTML += `
      <tr class="${classe}">
        <td>${nome}</td>
        <td>${a.telefone || ''}</td>
        <td>${venc || '-'}</td>
        <td>${formatMoney(a.valor || 0)}</td>
        <td class="${pago ? 'status-paid' : 'status-pend'}">${pago ? 'Pago' : 'Pendente'}</td>
        <td>
          <button class="btn" onclick="onEditar('${a.id}')">Editar</button>
          <button class="btn" onclick="onPagar('${a.id}')">Pagar</button>
          <button class="btn" onclick="onExcluir('${a.id}')">Excluir</button>
        </td>
      </tr>
    `;
    });

    document.getElementById('count-alunos').innerText = state.alunos.length;
    document.getElementById('total-alunos').innerText = state.alunos.length;
    document.getElementById('total-pendentes').innerText = pend;
    document.getElementById('valor-receber').innerText = formatMoney(valorReceber);

    // preencher listas de cobrança
    const lv = document.getElementById('listaVencidos');
    const lh = document.getElementById('listaHoje');
    lv.innerHTML = vencidos.length ? vencidos.map(x => `<div>${x.nome} — ${formatMoney(x.valor)} — ${x.vencimento}</div>`).join('') : 'Nenhum vencido';
    lh.innerHTML = hojeList.length ? hojeList.map(x => `<div>${x.nome} — ${formatMoney(x.valor)}</div>`).join('') : 'Nenhum vencendo hoje';
}

// AÇÕES (botões)
document.addEventListener('DOMContentLoaded', () => {
    // navegação simples
    window.showPage = (pageId) => {
        document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
        document.getElementById(pageId).classList.remove('hidden');
        // atualizar quando abrir páginas
        if (pageId === 'alunos' || pageId === 'dashboard' || pageId === 'cobrancas') carregarAlunos();
    };

    // form cadastro
    const form = document.getElementById('formCadastro');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const aluno = {
            nome: document.getElementById('nome').value.trim(),
            telefone: document.getElementById('telefone').value.trim(),
            vencimento: document.getElementById('vencimento').value,
            valor: Number(document.getElementById('valor').value || 0)
        };
        await saveAlunoToApi(aluno);
        form.reset();
        carregarAlunos();
        showPage('alunos');
    });

    // search
    const search = document.getElementById('search');
    if (search) search.addEventListener('input', (e) => renderAlunos(e.target.value));

    // editar form
    document.getElementById('formEditar').addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('editId').value;
        const dados = {
            nome: document.getElementById('editNome').value.trim(),
            telefone: document.getElementById('editTelefone').value.trim(),
            vencimento: document.getElementById('editVencimento').value,
            valor: Number(document.getElementById('editValor').value || 0)
        };
        await updateAlunoToApi(id, dados);
        closeEditModal();
        carregarAlunos();
    });

    // initial load
    carregarAlunos();
});

// handlers usados na tabela
function onEditar(id) {
    // encontra aluno e abre modal preenchido
    const a = state.alunos.find(x => String(x.id) === String(id));
    if (!a) return alert('Aluno não encontrado');
    document.getElementById('editId').value = a.id;
    document.getElementById('editNome').value = a.nome;
    document.getElementById('editTelefone').value = a.telefone || '';
    document.getElementById('editVencimento').value = (a.vencimento || '').slice(0, 10);
    document.getElementById('editValor').value = a.valor || 0;
    document.getElementById('editModal').classList.remove('hidden');
}

function closeEditModal() {
    document.getElementById('editModal').classList.add('hidden');
}

async function onPagar(id) {
    await marcarPagoApi(id);
    carregarAlunos();
}

async function onExcluir(id) {
    if (!confirm('Deseja excluir?')) return;
    await deletarAlunoApi(id);
    carregarAlunos();
}
