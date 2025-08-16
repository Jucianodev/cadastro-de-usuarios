const STORAGE_KEY = 'cadastroForm:v1';

const form = document.getElementById('cadastroForm');
const statusBox = document.getElementById('status');
const cepInput = document.getElementById('cep');
const rua = document.getElementById('rua');
const bairro = document.getElementById('bairro');
const cidade = document.getElementById('cidade');
const estado = document.getElementById('estado');
const limparBtn = document.getElementById('limpar');

// Funções auxiliares
const onlyDigits = (v) => v.replace(/\D/g, '');
const formatCEP = (v) => {
  const d = onlyDigits(v).slice(0, 8);
  if (d.length <= 5) return d;
  return d.slice(0, 5) + '-' + d.slice(5);
};
const setStatus = (msg, type = '') => {
  statusBox.className = type === 'ok' ? 'status-ok' : type === 'err' ? 'status-err' : '';
  statusBox.textContent = msg || '';
};
const setLoading = (is) => {
  form.classList.toggle('loading', is);
};

// LocalStorage
const saveForm = () => {
  const data = Object.fromEntries(new FormData(form).entries());
  data.cep = onlyDigits(cepInput.value);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};
const restoreForm = () => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;
  try {
    const data = JSON.parse(raw);
    for (const [k, v] of Object.entries(data)) {
      const field = form.elements.namedItem(k);
      if (field) field.value = k === 'cep' ? formatCEP(String(v)) : String(v);
    }
    // Se tiver CEP salvo e endereço vazio, reconsulta
    const cepDigits = onlyDigits(cepInput.value);
    if (cepDigits.length === 8 && (!rua.value && !cidade.value)) {
      fetchCEP(cepDigits);
    }
  } catch {}
};

// Busca CEP automaticamente ao digitar
let cepTimer = null;
cepInput.addEventListener('input', () => {
  const formatted = formatCEP(cepInput.value);
  if (cepInput.value !== formatted) cepInput.value = formatted;

  const digits = onlyDigits(cepInput.value);
  if (digits.length === 8) {
    clearTimeout(cepTimer);
    cepTimer = setTimeout(() => fetchCEP(digits), 300);
  } else {
    setStatus('');
  }
  saveForm();
});

async function fetchCEP(cepDigits) {
  setLoading(true);
  setStatus('Consultando CEP...');
  try {
    const resp = await fetch(`https://viacep.com.br/ws/${cepDigits}/json/`);
    if (!resp.ok) throw new Error('Falha na requisição');
    const data = await resp.json();
    if (data.erro) {
      setStatus('CEP não encontrado.', 'err');
      return;
    }
    rua.value = data.logradouro || '';
    bairro.value = data.bairro || '';
    cidade.value = data.localidade || '';
    estado.value = data.uf || '';
    setStatus('Endereço preenchido automaticamente.', 'ok');
    saveForm();
  } catch (err) {
    setStatus('Erro ao consultar o CEP.', 'err');
  } finally {
    setLoading(false);
  }
}

// Salva os outros campos
form.addEventListener('input', (e) => {
  if (e.target === cepInput) return;
  saveForm();
});

// Restaurar dados ao carregar
window.addEventListener('DOMContentLoaded', restoreForm);

// Submit apenas para salvar no storage
form.addEventListener('submit', (e) => {
  e.preventDefault();
  saveForm();
  setStatus('Dados salvos localmente. Recarregue a página e verá tudo preenchido.', 'ok');
});

// Limpar storage
limparBtn.addEventListener('click', () => {
  form.reset();
  localStorage.removeItem(STORAGE_KEY);
  setStatus('Formulário limpo.');
});