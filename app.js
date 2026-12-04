// Troque pela URL do seu serviço no Render após o deploy
const API_URL = 'http://localhost:3000/api';

// --- LÓGICA DE AUTENTICAÇÃO ---
function alternarAuth(tipo) {
  document.getElementById('formLogin').classList.toggle('hidden', tipo !== 'login');
  document.getElementById('formCadastro').classList.toggle('hidden', tipo !== 'cadastro');
  document.getElementById('tabLogin').classList.toggle('active', tipo === 'login');
  document.getElementById('tabCadastro').classList.toggle('active', tipo === 'cadastro');
}

document.getElementById('formCadastro')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = document.getElementById('cadNome').value;
  const email = document.getElementById('cadEmail').value;
  const senha = document.getElementById('cadSenha').value;

  const res = await fetch(`${API_URL}/cadastro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome, email, senha })
  });

  if (res.ok) {
    alert('Cadastro realizado! Faça login para continuar.');
    alternarAuth('login');
  } else {
    const err = await res.json();
    alert(err.erro);
  }
});

document.getElementById('formLogin')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const senha = document.getElementById('loginSenha').value;

  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, senha })
  });

  const data = await res.json();
  if (res.ok) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));
    
    // Redireciona conforme o perfil
    window.location.href = data.usuario.tipo === 'admin' ? 'admin.html' : 'turista.html';
  } else {
    alert(data.erro);
  }
});

function sair() {
  localStorage.clear();
  window.location.href = 'index.html';
}

// --- LÓGICA DO PAINEL ADMIN (UPLOAD E POSTAGEM) ---
function converterImagemBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
}

document.getElementById('formEvento')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const token = localStorage.getItem('token');
  const arquivo = document.getElementById('imagemInput').files[0];
  const imagem_url = await converterImagemBase64(arquivo);

  const payload = {
    titulo: document.getElementById('titulo').value,
    data_evento: document.getElementById('data_evento').value,
    horario: document.getElementById('horario').value,
    local: document.getElementById('local').value,
    descricao: document.getElementById('descricao').value,
    imagem_url
  };

  const res = await fetch(`${API_URL}/eventos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    alert('Evento publicado com sucesso!');
    e.target.reset();
  } else {
    alert('Erro ao publicar evento. Verifique se você é administrador.');
  }
});

// --- LÓGICA DO TURISTA (FILTRO HOJE VS TODOS) ---
async function carregarEventos(filtro) {
  const token = localStorage.getItem('token');
  const usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
  
  if (!token) return window.location.href = 'index.html';
  if (document.getElementById('nomeUsuario')) {
    document.getElementById('nomeUsuario').textContent = `Olá, ${usuario.nome}`;
  }

  // Atualiza visual das abas
  document.getElementById('btnHoje').classList.toggle('active', filtro === 'hoje');
  document.getElementById('btnTodos').classList.toggle('active', filtro === 'todos');

  const endpoint = filtro === 'hoje' ? '/eventos/hoje' : '/eventos';
  const res = await fetch(`${API_URL}${endpoint}`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });

  const eventos = await res.json();
  const container = document.getElementById('listaEventos');
  const statusBar = document.getElementById('statusFiltro');

  const hojeFormatado = new Date().toLocaleDateString('pt-BR');
  statusBar.textContent = filtro === 'hoje'
    ? `Exibindo programação confirmada para hoje (${hojeFormatado}):`
    : 'Exibindo toda a agenda de próximos eventos:';

  if (eventos.length === 0) {
    container.innerHTML = `<p>Nenhuma novidade cadastrada para ${filtro === 'hoje' ? 'o dia de hoje' : 'os próximos dias'}.</p>`;
    return;
  }

  container.innerHTML = eventos.map(ev => {
    // Formata data YYYY-MM-DD para DD/MM/YYYY sem erro de fuso
    const [ano, mes, dia] = ev.data_evento.split('T')[0].split('-');
    const dataBR = `${dia}/${mes}/${ano}`;

    return `
      <article class="card-evento">
        <img src="${ev.imagem_url}" alt="${ev.titulo}">
        <div class="card-body">
          ${filtro === 'hoje' ? '<span class="badge-hoje">ACONTECE HOJE</span>' : ''}
          <h3>${ev.titulo}</h3>
          <p class="card-meta">📅 ${dataBR} às ${ev.horario.slice(0,5)} | 📍 ${ev.local}</p>
          <p>${ev.descricao}</p>
        </div>
      </article>
    `;
  }).join('');
}