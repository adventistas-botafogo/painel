// Cadastros do app Adventistas Botafogo: "Meu perfil", "Cadastrar evento", "Enviar escala", "Equipes" e "Aprovações".
// Usa o Firebase (login + banco Firestore). Sem configuração em firebase-config.js,
// as três áreas só mostram um aviso e o resto do app segue funcionando.
import { firebaseConfig } from './firebase-config.js?v=cad7';

const FBV = '10.12.2', FBURL = `https://www.gstatic.com/firebasejs/${FBV}/`;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pd = s => { const [a, b, c] = String(s || '').split('-').map(Number); return new Date(a || 2000, (b || 1) - 1, c || 1); };
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dLonga = s => { const d = pd(s); return DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MES[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' de ' + d.getFullYear() : ''); };
const dBr = s => s ? s.split('-').reverse().join('/') : '';
const hoje = () => ymd(new Date());
const digitos = s => String(s || '').replace(/\D/g, '');
const fone = s => { const d = digitos(s).slice(0, 11); if (d.length < 3) return d; if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`; if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`; return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`; };
const wa = (num, msg) => { const d = digitos(num); return `https://wa.me/${d.length <= 11 ? '55' + d : d}?text=${encodeURIComponent(msg)}`; };
const fotoOk = f => /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(String(f || ''));
const ls = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const lsJ = { get: (k, d) => { try { return JSON.parse(ls.get(k)) ?? d; } catch { return d; } }, set: (k, v) => ls.set(k, JSON.stringify(v)) };
const painel = () => window.painel || { dados: () => ({ ev: [], prog: [] }), deps: () => [], eventosExtra: () => {} };

// Departamentos e funções da pessoa (cadastros antigos tinham um só: dept + funcao)
// Departamentos que mudaram de nome: cadastros antigos continuam no lugar certo
const NOVO_NOME = { 'Pastorado': 'Pastores', 'Ministério da ASA': 'Ministério da Ação Solidária Adventista' };
const cargosDe = p => ((p && Array.isArray(p.cargos) && p.cargos.length) ? p.cargos : (p && p.dept ? [{ dept: p.dept, funcao: p.funcao || '' }] : []))
  .map(c => NOVO_NOME[c.dept] ? { ...c, dept: NOVO_NOME[c.dept] } : c);
const cargosHtml = p => cargosDe(p).map(c => `<span>${esc(c.funcao)} · ${esc(c.dept)}</span>`).join('');
const LOCAIS = ['Nave da igreja', 'Salão jovem', 'Quadra', 'Outro'];
// Tipo do evento (mesma lista do firestore.rules e do index.html)
const TIPOS = [
  ['Culto', 'o culto em si, ex.: Culto Divino, Culto de Domingo'],
  ['Atividade dentro do culto', 'algo que acontece durante um culto, ex.: Santa Ceia, batismo, homenagem'],
  ['Reunião', 'ex.: reunião de departamento, comissão'],
  ['Musical', 'ex.: cantata, musical de Natal'],
  ['Outro', 'você escreve qual é']
];
const CULTOS_EV = [['Culto Divino', 'sábado de manhã'], ['Culto de Domingo', 'domingo, 19h'], ['Culto de Oração (quarta)', 'quarta, 19h30']];
const tipoEv = e => !e || !e.tipo ? '' : e.tipo === 'Outro' ? (String(e.tipoOutro || '').trim() || 'Outro') : e.tipo === 'Atividade dentro do culto' ? (e.culto ? 'Atividade no ' + e.culto : 'Atividade dentro do culto') : e.tipo;
// Locais do pedido: lista "locais" (vários) ou, em pedidos antigos, um só "local"
const localTxt = e => (Array.isArray(e.locais) ? e.locais : [e.local]).filter(Boolean).map(l => l === 'Outro' ? (e.localOutro || 'Outro local') : l).join(', ');
const NOMES = { perfil: 'Meu perfil', 'novo-evento': 'Cadastrar evento ou atividade', 'enviar-escala': 'Enviar escala', equipes: 'Equipes', aprovacoes: 'Aprovações' };
// WhatsApp da Gisely (Programação), para quem preferir mandar a escala por lá
const WA_GISELY = '22998342568';
const PDF_MAX = 5 * 1024 * 1024, PDF_PARTE = 900000;
const ST = { pendente: ['Em análise', 'pend'], aprovado: ['Aprovado', 'ok'], recusado: ['Não aprovado', 'no'] };
const selo = s => { const [t, c] = ST[s] || ST.pendente; return `<span class="selo ${c}">${t}</span>`; };

// Estado
const st = {
  semConfig: !firebaseConfig, erroInicio: false,
  user: undefined, perfil: undefined, admin: false, adminVisto: false, nivel: null, lidOn: false, ctrlOn: false,
  minhas: [], aprovados: [], perfis: [], pendEv: [], decEv: [], diaPend: {}, lista: [], listaOn: false, pq: '', eqAb: new Set(),
  authModo: 'entrar', editando: false, enviado: null, abertos: new Set(),
  dP: {}, dE: { locais: [] }, msgAdm: '', avisos: lsJ.get('cad-avisos', []),
  minhasEsc: [], pendEsc: [], decEsc: [], dS: {}, pdf: null, enviadoEsc: null, aprTab: '', linhas: {}, notaEsc: {}, notasApp: {}, deptEsc: {}, pdfUrl: {}, pdfMsg: {}, ajustes: {}
};
let F = null, A = null, db = null, auth = null, ouvintes = [];

// Telas
const box = document.createElement('div');
box.id = 'extra';
box.innerHTML = Object.keys(NOMES).map(k => `<section id="x-${k}" class="band" hidden><div class="wrap xw"></div></section>`).join('');
$('main').after(box);

const atual = () => { const h = location.hash.slice(1); return NOMES[h] ? h : null; };
function rota() {
  if (location.hash === '#perfis') return location.replace('#equipes'); // endereço antigo de "Perfis cadastrados"
  const v = atual();
  document.body.classList.toggle('extra', !!v);
  for (const k in NOMES) $('#x-' + k).hidden = k !== v;
  if (v) { document.title = NOMES[v] + ' · Adventistas Botafogo'; desenha(); }
  else document.title = 'Adventistas Botafogo';
}
addEventListener('hashchange', rota);
// Equipes: lembra quais departamentos ficaram abertos quando a tela é redesenhada
document.addEventListener('toggle', e => { const d = e.target.dataset && e.target.dataset.eq; if (d === undefined || semAcento(st.pq).trim()) return; if (e.target.open) st.eqAb.add(d); else st.eqAb.delete(d); }, true);

function desenha() {
  confereNivel();
  marcadores();
  const v = atual();
  if (!v) return;
  const alvo = $('#x-' + v + ' .xw');
  const ae = document.activeElement, fid = ae && alvo.contains(ae) && ae.id, sel = fid && ae.selectionStart;
  alvo.innerHTML = ({ perfil: telaPerfil, 'novo-evento': telaEvento, 'enviar-escala': telaEscala, equipes: telaEquipes, aprovacoes: telaAprov })[v]();
  if (fid) { const n = document.getElementById(fid); if (n) { n.focus(); try { if (sel != null) n.setSelectionRange(sel, sel); } catch {} } }
  if (v === 'novo-evento' && st.dE.data) carregaDia(st.dE.data);
}

const topo = (t, sub) => `<div class="bar"><h2>${esc(t)}</h2></div>${sub ? `<p class="xsub">${sub}</p>` : ''}`;
const aviso = t => `<div class="xaviso">${t}</div>`;
const carregando = () => '<p class="empty">Carregando…</p>';
const SEMCONFIG = aviso('<b>Esta área está sendo preparada.</b><br>Em breve os líderes vão poder fazer o cadastro de perfil e cadastrar eventos e atividades por aqui. Enquanto isso, todas as outras áreas do app continuam funcionando normalmente.');

// ---------- Meu perfil ----------
function telaPerfil() {
  const t = topo('Meu perfil');
  if (st.semConfig) return t + SEMCONFIG;
  if (st.erroInicio) return t + aviso('Não foi possível conectar agora. Verifique a internet e abra esta tela de novo.');
  if (st.user === undefined) return t + carregando();
  if (!st.user) return t + telaLogin();
  if (st.perfil === undefined) return t + carregando();
  if (!st.perfil || st.editando) return t + formPerfil();
  return t + cartaoPerfil();
}

function telaLogin() {
  const criar = st.authModo === 'criar';
  return `<div class="xcx">
  <p><b>Área dos líderes.</b> Aqui os líderes e responsáveis de departamento fazem o <b>cadastro de perfil</b>. Depois que a Gisely (Programação) aprovar o seu cadastro, o app passa a mostrar a programação, as escalas, os eventos e as ferramentas da liderança.</p>
  <p class="mut">Membros não precisam de cadastro: os canais oficiais da igreja e a Agenda oficial ficam na tela de Início.</p>
  <button type="button" class="pri xbt" data-x="google">Entrar com a conta Google</button>
  <p class="ou"><span>ou com e-mail e senha</span></p>
  <div class="stabs" role="tablist"><button type="button" role="tab" aria-selected="${!criar}" data-x="modo:entrar">Já tenho conta</button><button type="button" role="tab" aria-selected="${criar}" data-x="modo:criar">Criar conta</button></div>
  <form id="flog" class="xf" novalidate>
    <label class="f">E-mail<input id="lmail" type="email" name="email" autocomplete="email" required></label>
    <label class="f">Senha${criar ? ' (mínimo 6 caracteres)' : ''}<input id="lsenha" type="password" name="senha" autocomplete="${criar ? 'new-password' : 'current-password'}" minlength="6" required></label>
    ${criar ? '<label class="f">Repita a senha<input id="lsenha2" type="password" name="senha2" autocomplete="new-password" minlength="6" required></label>' : ''}
    <p class="xerr" id="lerr" role="alert"></p>
    <button class="pri xbt">${criar ? 'Criar conta' : 'Entrar'}</button>
    ${criar ? '' : '<button type="button" class="xlink" data-x="esqueci">Esqueci minha senha</button>'}
  </form></div>`;
}

function opcoesDept(sel) {
  const g = painel().deps();
  return '<option value="">Selecione o departamento</option>' + g.map(([n, ds]) => `<optgroup label="${esc(n)}">${ds.map(d => `<option${d === sel ? ' selected' : ''}>${esc(d)}</option>`).join('')}</optgroup>`).join('');
}

function formPerfil() {
  const p = st.perfil || {}, d = st.dP;
  const v = k => esc(d[k] ?? p[k] ?? '');
  const foto = d.foto ?? p.foto;
  const ap = p.status === 'aprovado';
  return `${st.perfil ? '' : '<p class="xsub">Preencha seus dados. Seu cadastro vai para análise e, depois de aprovado, a área da liderança é liberada no app.</p>'}
  ${st.editando && ap ? aviso('Ao salvar alterações, seu cadastro volta para análise até ser aprovado de novo.') : ''}
  <form id="fperfil" class="xf" novalidate>
    <div class="xfoto">
      <span class="av">${fotoOk(foto) ? `<img src="${esc(foto)}" alt="Sua foto">` : '<span>Foto</span>'}</span>
      <label class="xbt2">${fotoOk(foto) ? 'Trocar foto' : 'Escolher foto'}<input type="file" id="pfoto" accept="image/*" hidden></label>
    </div>
    <label class="f">Nome completo<input id="pnome" name="nome" autocomplete="name" required value="${v('nome')}"></label>
    <fieldset class="xcarg"><legend>Departamentos e funções</legend>
      <p class="mut">Se você atua em mais de um departamento, toque em “Adicionar outro departamento”.</p>
      ${(d.cargos ?? (cargosDe(p).length ? cargosDe(p) : [{ dept: '', funcao: '' }])).map((c, i) => `<div class="xcr">
        <label class="f">Departamento${i ? ' ' + (i + 1) : ''}<select id="pcd${i}" name="cdept" data-ci="${i}" required>${opcoesDept(c.dept)}</select></label>
        <label class="f">Sua função nesse departamento<input id="pcf${i}" name="cfuncao" data-ci="${i}" required placeholder="Ex.: Líder, Secretária, Professor…" value="${esc(c.funcao)}"></label>
        ${i ? `<button type="button" class="xlink" data-x="rmc:${i}">Remover este departamento</button>` : ''}
      </div>`).join('')}
      <button type="button" class="xbt2" data-x="addc">+ Adicionar outro departamento</button>
    </fieldset>
    <label class="f">Data de nascimento<input id="pnasc" type="date" name="nasc" required max="${hoje()}" value="${v('nasc')}"></label>
    <label class="f">WhatsApp (com DDD)<input id="pwhats" type="tel" name="whats" inputmode="tel" autocomplete="tel-national" required placeholder="(21) 99999-9999" value="${esc(fone(d.whats ?? p.whats ?? ''))}"></label>
    <p class="xerr" id="perr" role="alert"></p>
    <div class="xbts"><button class="pri xbt">${st.perfil ? 'Salvar e enviar para análise' : 'Enviar cadastro'}</button>${st.perfil ? '<button type="button" class="xbt" data-x="cancelaEd">Cancelar</button>' : ''}</div>
  </form>
  <button type="button" class="xlink" data-x="sair">Sair da conta (${esc(st.user.email || '')})</button>
  <p class="xuid">Código da conta (UID): <code>${esc(st.user.uid)}</code> <button type="button" class="xlink" data-x="uid">Copiar</button></p>`;
}

function cartaoPerfil() {
  const p = st.perfil, s = p.status || 'pendente';
  const stx = {
    pendente: '<b>Cadastro em análise.</b> A Gisely (Programação) vai analisar o seu cadastro. Assim que for aprovado, a área da liderança aparece no app e você recebe um aviso.',
    aprovado: '<b>Cadastro aprovado!</b> A área da liderança está liberada: programação, escalas, eventos e o cadastro de eventos e atividades.',
    recusado: `<b>Cadastro não aprovado.</b>${p.motivo ? ' Motivo: ' + esc(p.motivo) + '.' : ''} Você pode corrigir os dados e enviar de novo.`
  }[s];
  const minhas = [...st.minhas].sort((a, b) => String(b.data).localeCompare(String(a.data)));
  return `<div class="pcard">
    <span class="av g">${fotoOk(p.foto) ? `<img src="${esc(p.foto)}" alt="Sua foto">` : ''}</span>
    <div><b>${esc(p.nome)}</b>${cargosHtml(p)}<span>Nascimento: ${esc(dBr(p.nasc))}</span><span>WhatsApp: ${esc(fone(p.whats))}</span>${selo(s)}</div>
  </div>
  <div class="xst ${ST[s][1]}">${stx}</div>
  <div class="xbts">
    ${s === 'aprovado' ? '<a class="pri xbt" href="#novo-evento">Cadastrar evento ou atividade</a><a class="xbt" href="#enviar-escala">Enviar escala</a>' : ''}
    <button type="button" class="xbt" data-x="editar">${s === 'recusado' ? 'Corrigir cadastro' : 'Editar cadastro'}</button>
    ${st.admin ? '<a class="xbt" href="#aprovacoes">Aprovações</a>' : ''}
  </div>
  ${caixaNotif()}
  <h3 class="xh3">Meus eventos e atividades</h3>
  ${minhas.length ? `<ul class="xlist">${minhas.map(e => `<li>
      <div class="xlh"><b>${esc(e.titulo)}</b>${selo(e.status)}</div>
      <span>${esc(dLonga(e.data))}${e.hora ? ' · ' + esc(e.hora) : ''} · ${esc(localTxt(e))}</span>
      <span>${tipoEv(e) ? esc(tipoEv(e)) + ' · ' : ''}${esc(e.dept)}</span>
      ${e.status === 'pendente' ? '<small>Em análise pelos Pastores e pelo departamento de Programação.</small>' : ''}
      ${e.status === 'aprovado' ? '<small>Aprovado e incluído na agenda da igreja.</small>' : ''}
      ${e.status === 'recusado' && e.motivo ? `<small>Motivo: ${esc(e.motivo)}</small>` : ''}
      ${e.status === 'pendente' ? `<button type="button" class="xlink" data-x="cancelaEv:${esc(e.id)}">Cancelar este pedido</button>` : ''}
    </li>`).join('')}</ul>` : `<p class="empty">Você ainda não cadastrou nenhum evento.${s === 'aprovado' ? '' : ' Isso fica disponível depois que seu cadastro for aprovado.'}</p>`}
  ${st.minhasEsc.length ? `<h3 class="xh3">Minhas escalas enviadas</h3>${listaMinhasEsc()}` : ''}
  <button type="button" class="xlink" data-x="sair">Sair da conta (${esc(st.user.email || '')})</button>
  <p class="xuid">Código da conta (UID): <code>${esc(st.user.uid)}</code> <button type="button" class="xlink" data-x="uid">Copiar</button></p>`;
}

function caixaNotif() {
  if (!('Notification' in window)) {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return ios ? '<p class="xnot">Para receber avisos no iPhone, adicione o app à tela de início (Compartilhar › Adicionar à Tela de Início) e abra por lá. Os avisos também aparecem aqui e na tela de Início do app.</p>' : '';
  }
  if (Notification.permission === 'granted') return '<p class="xnot">Avisos ativados neste aparelho.</p>';
  if (Notification.permission === 'denied') return '<p class="xnot">Os avisos estão bloqueados neste aparelho. Para receber, libere as notificações do app nas configurações do navegador. Os avisos também aparecem aqui e na tela de Início do app.</p>';
  return '<div class="xnot"><span>Quer receber um aviso neste aparelho quando seu cadastro ou seus eventos forem aprovados?</span><button type="button" class="xbt" data-x="notif">Ativar avisos</button></div>';
}

// ---------- Cadastrar evento ----------
function telaEvento() {
  const t = topo('Cadastrar evento ou atividade');
  if (st.semConfig) return t + SEMCONFIG;
  if (st.erroInicio) return t + aviso('Não foi possível conectar agora. Verifique a internet e abra esta tela de novo.');
  if (st.user === undefined || (st.user && st.perfil === undefined)) return t + carregando();
  const bloq = msg => t + `<div class="xcx">${msg}</div>`;
  if (!st.user) return bloq('<p>Só quem tem <b>cadastro de perfil aprovado</b> pode cadastrar eventos e atividades.</p><p class="mut">Faça seu cadastro em “Meu perfil”. Depois que ele for aprovado, você volta aqui.</p><a class="pri xbt" href="#perfil">Fazer meu cadastro</a>');
  if (!st.perfil) return bloq('<p>Você ainda não preencheu o seu cadastro de perfil.</p><p class="mut">Só quem tem cadastro aprovado pode cadastrar eventos e atividades.</p><a class="pri xbt" href="#perfil">Preencher meu cadastro</a>');
  if (st.perfil.status !== 'aprovado') return bloq(`<p>Seu cadastro de perfil está <b>${st.perfil.status === 'recusado' ? 'como não aprovado' : 'em análise'}</b>.</p><p class="mut">Assim que ele for aprovado, você poderá cadastrar eventos e atividades por aqui.</p><a class="xbt" href="#perfil">Ver meu perfil</a>`);
  if (st.enviado) return t + `<div class="xst pend"><b>Evento enviado para análise!</b><br>“${esc(st.enviado)}” será analisado pelos Pastores e pelo departamento de Programação da igreja. Você acompanha a resposta em “Meu perfil” e recebe um aviso quando for aprovado.</div>
    <div class="xbts"><a class="pri xbt" href="#perfil">Ver em Meu perfil</a><button type="button" class="xbt" data-x="outro">Cadastrar outro</button></div>`;
  const d = st.dE, v = k => esc(d[k] ?? '');
  return t + `<p class="xsub">O evento ou atividade cadastrado será analisado pelos <b>Pastores</b> e pelo <b>departamento de Programação</b> da igreja antes de entrar na agenda.</p>
  <form id="fevento" class="xf" novalidate>
    <label class="f">Nome do evento ou atividade<input id="etit" name="titulo" required value="${v('titulo')}" placeholder="Ex.: Santa Ceia, Musical de Natal – Paz, Reunião da Comissão"></label>
    <fieldset class="xloc xtipo"><legend>Tipo</legend>
      ${TIPOS.map(([t, x], i) => `<label><input type="radio" name="tipo" id="etipo${i}" value="${esc(t)}"${d.tipo === t ? ' checked' : ''} required> <span>${esc(t)}<small>${esc(x)}</small></span></label>`).join('')}
    </fieldset>
    ${d.tipo === 'Atividade dentro do culto' ? `<label class="f">Em qual culto vai acontecer?<select id="eculto" name="culto" required><option value=""></option>${CULTOS_EV.map(([c, h]) => `<option value="${esc(c)}"${d.culto === c ? ' selected' : ''}>${esc(c)} (${esc(h)})</option>`).join('')}</select></label>` : ''}
    ${d.tipo === 'Outro' ? `<label class="f">Qual é o tipo?<input id="etipooutro" name="tipoOutro" required value="${v('tipoOutro')}" placeholder="Ex.: Batismo, Feira, Passeio"></label>` : ''}
    <label class="f">Departamento responsável<select id="edept" name="dept" required>${opcoesDept(d.dept ?? (cargosDe(st.perfil)[0] || {}).dept)}</select></label>
    <label class="f">Data<input id="edata" type="date" name="data" required min="${hoje()}" value="${v('data')}"></label>
    <div id="edia" class="xdia" aria-live="polite">${d.data ? diaHtml(d.data) : ''}</div>
    <label class="f">Horário de início<input id="ehora" type="time" name="hora" required value="${v('hora')}"></label>
    <fieldset class="xloc"><legend>Local</legend>
      <p class="mut">Marque todos os locais que vão ser usados.</p>
      ${LOCAIS.map((l, i) => `<label><input type="checkbox" name="local" id="eloc${i}" value="${esc(l)}"${d.locais.includes(l) ? ' checked' : ''}> ${esc(l)}</label>`).join('')}
    </fieldset>
    ${d.locais.includes('Outro') ? `<label class="f">Qual é o outro local?<input id="eoutro" name="localOutro" required value="${v('localOutro')}" placeholder="Ex.: Cozinha da igreja"></label>` : ''}
    <label class="f">Observações e descrição do evento ou atividade<textarea id="eobs" name="obs" rows="5" placeholder="Conte o que for importante: objetivo, público, horário de montagem, equipamentos, quem vai participar…">${v('obs')}</textarea></label>
    <p class="xerr" id="eerr" role="alert"></p>
    <button class="pri xbt">Enviar para análise</button>
  </form>`;
}

// O que já existe na data escolhida (agenda da igreja, cultos e pedidos em análise)
function jaNoDia(d, ignorar) {
  const S = painel().dados(), wd = pd(d).getDay(), it = [];
  const ceia = (S.ev || []).some(e => e.data === d && /santa ceia/i.test(String(e.titulo)));
  if (wd === 6) it.push({ h: ceia ? '9h' : '9h30', t: 'Escola Sabatina e Culto Divino', l: 'Nave da igreja', k: 'culto' });
  if (wd === 0) it.push({ h: '19h', t: 'Culto de Domingo', l: 'Nave da igreja', k: 'culto' });
  if (wd === 3) it.push({ h: '19h30', t: 'Culto de Oração (quarta)', l: 'Nave da igreja', k: 'culto' });
  const pg = (S.prog || []).find(p => p.data === d);
  if (pg && pg.titulo) it.push({ h: '', t: 'Programação: ' + pg.titulo, l: '', k: 'culto' });
  for (const e of (S.ev || []).filter(e => e.data <= d && (e.dataFim && e.dataFim > e.data ? e.dataFim : e.data) >= d).sort((a, b) => String(a.hora).localeCompare(String(b.hora))))
    it.push({ h: e.hora || '', t: e.titulo, l: [tipoEv(e), e.local, e.dept].filter(Boolean).join(' · '), k: 'ev' });
  for (const e of [...(st.diaPend[d] || []), ...st.pendEv.filter(x => x.data === d)].filter((x, i, a) => x.id !== ignorar && a.findIndex(y => y.id === x.id) === i))
    it.push({ h: e.hora || '', t: e.titulo, l: [tipoEv(e), localTxt(e), e.dept].filter(Boolean).join(' · '), k: 'pend', meu: st.user && e.uid === st.user.uid });
  return it;
}
const itensDia = it => `<ul>${it.map(i => `<li class="${i.k}"><span class="h">${esc(i.h) || '—'}</span><span><b>${esc(i.t)}</b>${i.l ? `<small>${esc(i.l)}</small>` : ''}${i.k === 'pend' ? `<em>${i.meu ? 'seu pedido · ' : ''}em análise</em>` : ''}</span></li>`).join('')}</ul>`;
function diaHtml(d) {
  const it = jaNoDia(d);
  const t = dLonga(d);
  return `<p class="xdt">${esc(t[0].toUpperCase() + t.slice(1))}</p>` + (it.length
    ? `<p>Veja o que já está marcado nesse dia:</p>${itensDia(it)}<p class="mut">Confira se o seu evento não coincide em horário ou local com o que já existe. Se estiver tudo certo, continue o cadastro.</p>`
    : '<p>Nenhum evento ou atividade marcado nesse dia até agora.</p>');
}
async function carregaDia(d) {
  if (!db || st.diaPend[d] !== undefined) return;
  st.diaPend[d] = [];
  try {
    const s = await F.getDocs(F.query(F.collection(db, 'solicitacoes'), F.where('data', '==', d)));
    st.diaPend[d] = s.docs.map(x => ({ ...x.data(), id: x.id })).filter(x => x.status === 'pendente');
  } catch { st.diaPend[d] = []; }
  const n = $('#edia'); if (n && st.dE.data === d) n.innerHTML = diaHtml(d);
}

// ---------- Enviar escala ----------
const ICWA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';
const mesTxt = m => { const [a, b] = String(m || '').split('-').map(Number); return a && b ? MES[b - 1] + ' de ' + a : ''; };
const mesPadrao = () => { const d = new Date(); d.setDate(1); if (new Date().getDate() > 15) d.setMonth(d.getMonth() + 1); return ymd(d).slice(0, 7); };
const tamTxt = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const tituloEsc = e => `Escala de ${e.dept}${e.mes ? ' · ' + mesTxt(e.mes) : ''}`;

function telaEscala() {
  const t = topo('Enviar escala', 'Mande para a Gisely (Programação) a escala que você montou para o seu departamento. Depois de aprovada, ela entra na aba <b>Escalas</b> do app.');
  const p = st.perfil, eu = p && p.nome ? `Aqui é ${primeiro(p.nome)}${cargosDe(p)[0] ? ', do ' + cargosDe(p)[0].dept : ''}. ` : '';
  const zap = `<section class="xopc"><h3 class="xh3">Opção 1 · Pelo WhatsApp</h3>
    <p>Se preferir, mande a escala (texto, foto ou PDF) direto no WhatsApp da Gisely. É só tocar no botão verde abaixo. Não precisa de cadastro.</p>
    <a class="xwa" target="_blank" rel="noopener" href="${esc(wa(WA_GISELY, `Olá, Gisely! ${eu}Segue a escala do meu departamento:`))}">${ICWA}<span>Enviar pelo WhatsApp da Gisely<small>(22) 99834-2568</small></span></a></section>`;
  const cab = t + zap + '<section class="xopc"><h3 class="xh3">Opção 2 · Pelo aplicativo</h3><p>Digite a escala no campo abaixo ou carregue o PDF. Ela chega na área de Aprovações da Gisely, e você acompanha a resposta aqui e em “Meu perfil”.</p>';
  const fim = '</section>';
  if (st.semConfig) return cab + SEMCONFIG + fim;
  if (st.erroInicio) return cab + aviso('Não foi possível conectar agora. Verifique a internet e abra esta tela de novo.') + fim;
  if (st.user === undefined || (st.user && st.perfil === undefined)) return cab + carregando() + fim;
  const bloq = msg => cab + `<div class="xcx">${msg}</div>` + fim;
  if (!st.user) return bloq('<p>Para enviar pelo app, entre com o seu <b>cadastro de perfil aprovado</b>. Se ainda não tem, use o WhatsApp acima.</p><a class="pri xbt" href="#perfil">Entrar ou fazer meu cadastro</a>');
  if (!p) return bloq('<p>Você ainda não preencheu o seu cadastro de perfil. Enquanto isso, mande a escala pelo WhatsApp acima.</p><a class="xbt" href="#perfil">Preencher meu cadastro</a>');
  if (p.status !== 'aprovado') return bloq(`<p>Seu cadastro de perfil está <b>${p.status === 'recusado' ? 'como não aprovado' : 'em análise'}</b>. Assim que for aprovado, você poderá enviar escalas por aqui. Enquanto isso, use o WhatsApp acima.</p><a class="xbt" href="#perfil">Ver meu perfil</a>`);
  const hist = st.minhasEsc.length ? `<h3 class="xh3">Escalas que você já enviou</h3>${listaMinhasEsc()}` : '';
  if (st.enviadoEsc) return cab + `<div class="xst pend"><b>Escala enviada!</b><br>“${esc(st.enviadoEsc)}” foi para a Gisely analisar. Você recebe um aviso quando ela responder.</div>
    <div class="xbts"><button type="button" class="pri xbt" data-x="outraEsc">Enviar outra escala</button><a class="xbt" href="#escalas">Ver a aba Escalas</a></div>` + fim + hist;
  const d = st.dS, pdf = st.pdf;
  return cab + `<form id="fescala" class="xf" novalidate>
    <label class="f">Departamento<select id="sdept" name="dept" required>${opcoesDept(d.dept ?? (cargosDe(p)[0] || {}).dept)}</select></label>
    <label class="f">Mês da escala<input id="smes" type="month" name="mes" required value="${esc(d.mes ?? mesPadrao())}"></label>
    <label class="f">Escala (digite ou cole aqui)<textarea id="stexto" name="texto" rows="10" maxlength="20000" placeholder="Uma pessoa por linha, com a data. Por exemplo:&#10;06/12 · Culto Divino&#10;Recepção da porta: Maria e João&#10;Mesa de som: Pedro&#10;&#10;13/12 · Culto Divino&#10;Recepção da porta: Ana">${esc(d.texto ?? '')}</textarea></label>
    <div class="xpdf"><span class="lb">Ou carregue o PDF da escala</span>
      ${pdf ? `<div class="xpdfa"><span><b>${esc(pdf.nome)}</b><small>${esc(tamTxt(pdf.tam))}</small></span><button type="button" class="xlink" data-x="tiraPdf">Remover</button></div>` : ''}
      <label class="xbt2">${pdf ? 'Trocar PDF' : 'Escolher PDF'}<input type="file" id="spdf" accept="application/pdf,.pdf" hidden></label>
      <small class="mut">Até 5 MB. Pode mandar o PDF e também escrever no campo acima.</small></div>
    <label class="f">Observações (opcional)<textarea id="sobs" name="obs" rows="3" maxlength="3000" placeholder="Ex.: A recepção começa às 9h.">${esc(d.obs ?? '')}</textarea></label>
    <small class="mut">As observações aparecem junto da escala no app, depois que a Gisely conferir.</small>
    <p class="xerr" id="serr" role="alert"></p>
    <button class="pri xbt">Enviar para a Gisely</button>
  </form>` + fim + hist;
}

function listaMinhasEsc() {
  const l = [...st.minhasEsc].sort((a, b) => tms(b.criadoEm) - tms(a.criadoEm));
  return `<ul class="xlist">${l.map(e => `<li>
    <div class="xlh"><b>${esc(tituloEsc(e))}</b>${selo(e.status)}</div>
    <span>${[e.texto ? 'Texto' : '', e.pdfNome ? 'PDF: ' + e.pdfNome : ''].filter(Boolean).map(esc).join(' · ')}${tms(e.criadoEm) ? ' · enviada em ' + esc(dBr(ymd(new Date(tms(e.criadoEm))))) : ''}</span>
    ${e.status === 'pendente' ? '<small>Em análise pela Gisely (Programação).</small>' : ''}
    ${e.status === 'aprovado' ? '<small>Aprovada e incluída na aba Escalas.</small>' : ''}
    ${e.status === 'recusado' && e.motivo ? `<small>Motivo: ${esc(e.motivo)}</small>` : ''}
    ${e.status === 'pendente' ? `<button type="button" class="xlink" data-x="cancelaEsc:${esc(e.id)}">Cancelar este envio</button>` : ''}
  </li>`).join('')}</ul>`;
}

// Lê a escala digitada (ou o texto do PDF) e tenta montar as linhas: data, culto, função e pessoa.
// É só um ponto de partida: a Gisely confere e ajusta antes de aprovar.
const MESN = { jan: 1, fev: 2, mar: 3, abr: 4, mai: 5, jun: 6, jul: 7, ago: 8, set: 9, out: 10, nov: 11, dez: 12 };
const CULTO_DIA = { 6: 'Culto Divino', 0: 'Culto de Domingo', 3: 'Culto de Oração (quarta)' };
// Frases que não são pessoas ("Recepção começa às 9h", "Obs: chegar cedo") viram observações da escala (lista .notas).
const NOTA_INI = /^(obs|observa[çc][ãa]o|observa[çc][õo]es|nota|notas|aten[çc][ãa]o|importante|lembrete|lembretes)(?=[\s.:;,–—-]|$)[\s.:;,–—-]*/i;
const NOTA_VERBO = /\b(come[cç]a(r|m|ndo)?|inicia(r|m|ndo)?|inicio|horario|chegar|chega|cheguem|chegada|favor|lembrar|lembrem|estar(ao)? (na|no|as|presentes?)|devem|deve|precisam?|antecedencia)\b/;
const NOTA_HORA = /^(as |a partir das |das |de )?\d{1,2}\s*(h|hs|horas?|:|h\d{2})?\s*(\d{2})?\s*(h|hs|horas?|min)?\s*(da manha|da tarde|da noite)?\.?$/;
const NOTA_GRUPO = /^((a|o|na|no|para|todos?|toda) )*(recepc|recepcao|recepcionistas?|porta|equipe|culto|escala|todos|diaconato|escola sabatina)\b[^:]*\bas \d{1,2}/;
const SEP_ESC = /\s*[:=](?!\d)\s*|\s+[-–—]\s+/;
function ehNota(txt) {
  const s = semAcento(txt).replace(/\([^)]*(\)|$)/g, ' ').replace(/\s{2,}/g, ' ').trim(), sep = s.match(SEP_ESC);
  if (!sep) return NOTA_VERBO.test(s) || NOTA_GRUPO.test(s) || NOTA_HORA.test(s) && /\d\s*(h|:)|^(as|das|a partir)/.test(s);
  const p = s.slice(sep.index + sep[0].length).trim();
  return !!p && (NOTA_VERBO.test(p) || NOTA_HORA.test(p));
}
function lerEscala(texto, mes) {
  const [ano0, mes0] = String(mes || hoje().slice(0, 7)).split('-').map(Number);
  const cultos = (painel().cultos ? painel().cultos() : []).slice().sort((a, b) => b.length - a.length);
  const out = [], notas = []; let dia = null, culto = '', soNotas = false;
  out.notas = notas;
  for (let ln of String(texto || '').split(/\r?\n/)) {
    ln = ln.replace(/^[\s•*·\-–—>]+/, '').replace(/\*|_/g, '').trim();
    if (!ln) continue;
    const ini = ln.match(NOTA_INI);
    if (ini) { const t = ln.slice(ini[0].length).trim(); if (t) notas.push(t); else soNotas = true; continue; }
    let resto = ln, achou = null, m;
    if ((m = resto.match(/\b(\d{1,2})\s*[\/.\-]\s*(\d{1,2})(?:\s*[\/.\-]\s*(\d{2,4}))?\b/))) achou = [+m[1], +m[2], m[3] ? +m[3] : 0];
    else if ((m = resto.match(/\b(\d{1,2})\s+de\s+(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-zç]*\.?(?:\s+de\s+(\d{4}))?/i))) achou = [+m[1], MESN[m[2].toLowerCase()], m[3] ? +m[3] : 0];
    else if ((m = resto.match(/\bdia\s+(\d{1,2})\b/i))) achou = [+m[1], mes0, 0];
    if (achou && achou[0] >= 1 && achou[0] <= 31 && achou[1] >= 1 && achou[1] <= 12) {
      let a = achou[2] ? (achou[2] < 100 ? 2000 + achou[2] : achou[2]) : ano0;
      if (!achou[2] && achou[1] < mes0 - 6) a++;
      if (!achou[2] && achou[1] > mes0 + 6) a--;
      dia = a + '-' + pad(achou[1]) + '-' + pad(achou[0]);
      culto = CULTO_DIA[pd(dia).getDay()] || '';
      resto = resto.replace(m[0], ' ');
      soNotas = false;
    }
    if (soNotas) { notas.push(ln); continue; }
    const sa = semAcento(resto);
    for (const c of cultos) { const i = sa.indexOf(semAcento(c)); if (i >= 0) { culto = c; resto = resto.slice(0, i) + ' ' + resto.slice(i + c.length); break; } }
    resto = resto.replace(/\b(s[áa]bado|s[áa]b|domingo|dom|segunda|ter[çc]a|quarta|quinta|sexta)(-feira)?\b\.?/gi, ' ').replace(/^[\s,;:·•|()\-–—]+|[\s,;:·•|()\-–—]+$/g, '').replace(/\s{2,}/g, ' ');
    if (/\([^)]*$/.test(resto)) resto += ')';
    if (resto && ehNota(resto)) { notas.push(ln); continue; }
    if (!resto || !dia) continue;
    let funcao = '', pessoa = resto;
    const sep = resto.match(SEP_ESC);
    if (sep) { funcao = resto.slice(0, sep.index).trim(); pessoa = resto.slice(sep.index + sep[0].length).trim(); }
    if (pessoa) out.push({ data: dia, culto, funcao: funcao.slice(0, 150), pessoa: pessoa.slice(0, 300) });
  }
  return out;
}

// Texto do PDF (para preencher as linhas). Usa o pdf.js, carregado só quando a Gisely pede.
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let pdfjsP = null;
const carregaPdfjs = () => pdfjsP ??= new Promise((ok, falha) => {
  const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
  s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; ok(window.pdfjsLib); };
  s.onerror = () => { pdfjsP = null; falha(); };
  document.head.append(s);
});
// Lê o PDF e monta as linhas. Primeiro tenta como tabela (datas nas colunas, funções nas linhas);
// se não achar tabela, lê o texto linha por linha como uma escala digitada.
async function linhasDoPdf(bytes, mes) {
  const lib = await carregaPdfjs(), doc = await lib.getDocument({ data: bytes }).promise, linhas = [], grade = [];
  const cultos = painel().cultos ? painel().cultos() : [];
  for (let n = 1; n <= doc.numPages; n++) {
    const pg = await doc.getPage(n), alt = pg.view[3], c = await pg.getTextContent(), g = new Map();
    const itens = c.items.filter(it => it.str && it.str.trim()).map(it => ({ s: it.str, x: it.transform[4], y: alt - it.transform[5], w: it.width || 0 }));
    grade.push(...lerGrade(itens, mes, cultos));
    for (const it of itens) { const y = Math.round(it.y / 3); if (!g.has(y)) g.set(y, []); g.get(y).push(it); }
    for (const y of [...g.keys()].sort((a, b) => a - b)) linhas.push(g.get(y).sort((a, b) => a.x - b.x).map(i => i.s.trim()).join(' '));
  }
  return grade.length ? grade : lerEscala(linhas.join('\n'), mes);
}

// Escala em tabela: cada bloco tem uma linha de datas (colunas); embaixo, cada função (à esquerda)
// com as pessoas de cada data. Uma função pode ocupar várias linhas da tabela (ex.: dois na recepção).
// itens: [{ s: texto, x, y (de cima para baixo), w: largura }]
function lerGrade(itens, mes, cultos) {
  const [ano0, mes0] = String(mes || hoje().slice(0, 7)).split('-').map(Number);
  const RDATA = /(\d{1,2})\s*[\/.]\s*(\d{1,2})(?:\s*[\/.]\s*(\d{2,4}))?/;
  const SODIA = /^(s[áa]bado|domingo|segunda|ter[çc]a|quarta|quinta|sexta)(-feira)?$/i;
  // Agrupa os pedaços de texto em linhas pela altura
  const ord = itens.slice().sort((a, b) => a.y - b.y || a.x - b.x), rows = [];
  for (const it of ord) { const r = rows[rows.length - 1]; if (r && Math.abs(it.y - r.y) < 3) r.it.push(it); else rows.push({ y: it.y, it: [it] }); }
  rows.forEach(r => r.it.sort((a, b) => a.x - b.x));
  const juntar = l => l.reduce((t, i, k) => t + (k && !/\s$/.test(t) && i.x - (l[k - 1].x + l[k - 1].w) > 1 ? ' ' : '') + i.s, '').replace(/\s+/g, ' ').trim();
  const cx = i => i.x + i.w / 2;
  const isoDe = (d, m, a) => {
    if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12)) return null;
    let y = a ? (a < 100 ? 2000 + a : a) : ano0;
    if (!a && m < mes0 - 6) y++;
    if (!a && m > mes0 + 6) y--;
    const dt = new Date(y, m - 1, d);
    return dt.getMonth() === m - 1 ? ymd(dt) : null;
  };
  const somaDias = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
  const cab = rows.map((r, i) => r.it.filter(it => RDATA.test(it.s) && /^\D{0,12}\d{1,2}\s*[\/.]\s*\d{1,2}(\s*[\/.]\s*\d{2,4})?\D{0,3}$/.test(it.s.trim())).length >= 2 ? i : -1).filter(i => i >= 0);
  const out = [];
  cab.forEach((ci, s) => {
    const hdr = rows[ci].it.filter(it => RDATA.test(it.s));
    const cols = hdr.map(it => cx(it));
    const passo = cols.length > 1 ? (cols[cols.length - 1] - cols[0]) / (cols.length - 1) : 80;
    const esq = cols[0] - passo / 2;
    // Datas das colunas; data com erro de digitação (ex.: 16/26) vira a anterior + 7 dias
    const datas = hdr.map(it => { const m = it.s.match(RDATA); return isoDe(+m[1], +m[2], m[3] ? +m[3] : 0); });
    for (let k = 0; k < datas.length; k++) if (!datas[k]) { if (k > 0 && datas[k - 1]) datas[k] = somaDias(datas[k - 1], 7); }
    for (let k = datas.length - 1; k >= 0; k--) if (!datas[k] && datas[k + 1]) datas[k] = somaDias(datas[k + 1], -7);
    const colDe = it => { let b = 0; cols.forEach((c, k) => { if (Math.abs(cx(it) - c) < Math.abs(cx(it) - cols[b])) b = k; }); return b; };
    // Linhas de dados deste bloco: até o próximo cabeçalho ou até o rodapé (Liderança, versículo…)
    const fim = s + 1 < cab.length ? cab[s + 1] : rows.length, dados = [], rotulos = [];
    let ini = ci; while (ini > 0 && (s === 0 || ini - 1 > cab[s - 1]) && rows[ini - 1].it.every(it => cx(it) < esq) && ci - ini < 4) ini--;
    for (let i = ci + 1; i < fim; i++) {
      const r = rows[i], dir = r.it.filter(it => cx(it) >= esq), txt = juntar(r.it);
      if (/:\s/.test(txt + ' ') || /lideran[çc]a|[“”"]/i.test(txt)) break;
      if (dir.length && SODIA.test(juntar(dir)) && !r.it.some(it => cx(it) < esq)) continue;
      if (dir.length) dados.push({ y: r.y, cel: dir, i });
    }
    if (!dados.length) return;
    const y0 = dados[0].y - 6, y1 = dados[dados.length - 1].y + 6;
    // Texto à esquerda: dentro da faixa das linhas de dados é função; antes delas é o nome do culto
    let desc = '';
    for (let i = ini; i < fim && i <= dados[dados.length - 1].i + 1; i++) {
      const l = rows[i].it.filter(it => cx(it) < esq); if (!l.length) continue;
      const y = rows[i].y;
      if (y >= y0 && y <= y1 && i > ci) rotulos.push({ y, t: juntar(l) });
      else if (i <= dados[0].i) desc += ' ' + juntar(l);
    }
    let culto = cultos.slice().sort((a, b) => b.length - a.length).find(c => semAcento(desc).includes(semAcento(c))) || '';
    const cultoDe = d => culto || CULTO_DIA[pd(d).getDay()] || desc.replace(/[()]/g, '').trim().slice(0, 150);
    // Cada função fica no meio das linhas que ocupa: divide as linhas em grupos seguidos, um por função
    const n = dados.length, m = rotulos.length, grupos = [];
    if (!m) dados.forEach(d => grupos.push({ t: '', l: [d] }));
    else if (m >= n) dados.forEach(d => { let b = rotulos[0]; for (const r of rotulos) if (Math.abs(r.y - d.y) < Math.abs(b.y - d.y)) b = r; const u = grupos[grupos.length - 1]; if (u && u.t === b.t) u.l.push(d); else grupos.push({ t: b.t, l: [d] }); });
    else {
      const custo = (a, b, r) => Math.abs(rotulos[r].y - (dados[a].y + dados[b].y) / 2);
      const C = Array.from({ length: m + 1 }, () => Array(n + 1).fill(Infinity)), P = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
      C[0][0] = 0;
      for (let r = 1; r <= m; r++) for (let b = r; b <= n - (m - r); b++) for (let a = r - 1; a < b; a++) {
        const v = C[r - 1][a] + custo(a, b - 1, r - 1); if (v < C[r][b]) { C[r][b] = v; P[r][b] = a; }
      }
      const cortes = []; for (let r = m, b = n; r > 0; r--) { const a = P[r][b]; cortes.unshift([a, b]); b = a; }
      cortes.forEach(([a, b], r) => grupos.push({ t: rotulos[r].t, l: dados.slice(a, b) }));
    }
    for (const gr of grupos) cols.forEach((_, k) => {
      if (!datas[k]) return;
      const nomes = gr.l.map(d => juntar(d.cel.filter(it => colDe(it) === k))).filter((t, j, l) => t && !/^[-–—.]+$/.test(t) && l.findIndex(u => semAcento(u) === semAcento(t)) === j);
      if (!nomes.length) return;
      const pessoa = nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0];
      out.push({ data: datas[k], culto: cultoDe(datas[k]), funcao: gr.t.slice(0, 150), pessoa: pessoa.slice(0, 300), _o: out.length });
    });
  });
  return out.sort((a, b) => a.data.localeCompare(b.data) || a._o - b._o).map(({ _o, ...l }) => l);
}
async function bytesDoPdf(id) {
  const s = await F.getDocs(F.collection(db, 'escalas_envios', id, 'pdf'));
  const b64 = s.docs.map(d => d.data()).sort((a, b) => a.i - b.i).map(d => d.parte).join('');
  const bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
const lerArquivo = arq => new Promise((ok, falha) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = falha; r.readAsDataURL(arq); });

// ---------- Equipes (líder + membros de cada departamento) ----------
const semAcento = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const primeiro = n => String(n || '').trim().split(/\s+/)[0];
const WA_IC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';
// Nome sem acento e sem "Pr." na frente, para ligar a lista de líderes ao cadastro da pessoa
// Letras dobradas contam como uma só (Soper = Sopper), para um erro de digitação não separar a pessoa do cargo
const partesNome = n => semAcento(n).replace(/^(pr|pra|pastor|pastora)\.?\s+/, '').replace(/([a-z])\1+/g, '$1').split(/\s+/).filter(Boolean);
const mesmoNome = (a, b) => { const x = partesNome(a), y = partesNome(b); return x.length > 0 && y.length > 0 && x[0] === y[0] && x[x.length - 1] === y[y.length - 1]; };
function telaEquipes() {
  const t = topo('Equipes', 'Toque no departamento para ver o líder e os membros da equipe. Toque em “WhatsApp” para falar direto com a pessoa.');
  if (st.semConfig) return t + SEMCONFIG;
  if (st.erroInicio) return t + aviso('Não foi possível conectar agora. Verifique a internet e abra esta tela de novo.');
  if (st.user === undefined || (st.user && st.perfil === undefined)) return t + carregando();
  const bloq = msg => t + `<div class="xcx">${msg}</div>`;
  const pode = st.admin || (st.perfil && st.perfil.status === 'aprovado');
  if (!st.user) return bloq('<p>Para proteger os contatos dos líderes e das equipes, esta área só aparece para quem tem <b>cadastro de perfil aprovado</b>.</p><a class="pri xbt" href="#perfil">Entrar ou fazer meu cadastro</a>');
  if (!pode) return bloq(`<p>Esta área aparece depois que o seu <b>cadastro de perfil</b> for aprovado.</p><a class="xbt" href="#perfil">${st.perfil ? 'Ver meu perfil' : 'Preencher meu cadastro'}</a>`);
  const todos = (st.admin ? st.perfis : st.lista).filter(p => p.status === 'aprovado');
  const eu = st.perfil && st.perfil.nome ? `, aqui é ${primeiro(st.perfil.nome)}` : '';
  const botaoWa = (p, rotulo) => p.whats ? `<a class="xwa" target="_blank" rel="noopener" href="${esc(wa(p.whats, `Olá, ${primeiro(p.nome)}${eu}! Peguei seu contato no app da Igreja Adventista de Botafogo.`))}" aria-label="Abrir WhatsApp de ${esc(p.nome)}">${WA_IC}${esc(rotulo)}</a>` : '';

  // Departamentos na mesma ordem da lista "Líderes 2027"; cadastros com departamento fora dela vão para "Outros"
  const grupos = (painel().lideres ? painel().lideres() : []).map(([g, ds]) => [g, ds.map(([d, ps]) => ({ d, ps }))]);
  const conhecidos = new Set(grupos.flatMap(([, ds]) => ds.map(x => x.d)));
  const outros = [...new Set(todos.flatMap(p => cargosDe(p).map(c => c.dept)).filter(d => d && !conhecidos.has(d)))].sort((a, b) => a.localeCompare(b));
  if (outros.length) grupos.push(['Outros departamentos', outros.map(d => ({ d, ps: [] }))]);

  const q = semAcento(st.pq).trim();
  let nVis = 0;
  const html = grupos.map(([g, ds]) => {
    const blocos = ds.map(({ d, ps }) => {
      // Líder: só quem está na lista "Líderes 2027" deste departamento. O cadastro aprovado com o mesmo nome traz o WhatsApp.
      const usados = new Set();
      const lideres = ps.map(([n, cargo, foto]) => {
        const nomes = n.includes(' e ') ? n.split(/\s+e\s+/) : [n];
        const achados = nomes.map(x => todos.find(p => mesmoNome(p.nome, x))).filter(Boolean);
        achados.forEach(p => usados.add(p.id));
        return { n, cargo, foto, achados };
      });
      const membros = todos.filter(p => !usados.has(p.id) && cargosDe(p).some(c => c.dept === d))
        .map(p => ({ p, funcao: (cargosDe(p).find(c => c.dept === d) || {}).funcao || '' }))
        .sort((a, b) => String(a.p.nome).localeCompare(String(b.p.nome)));
      const busca = semAcento([d, ...lideres.map(l => l.n + ' ' + l.cargo), ...membros.map(m => m.p.nome + ' ' + m.funcao)].join(' '));
      if (q && !busca.includes(q)) return '';
      nVis++;
      const lidHtml = lideres.length ? `<ul class="xcont">${lideres.map(l => `<li>
          <span class="av">${fotoLider(l)}</span>
          <span class="xcn"><b>${esc(l.n)}</b><span class="xfn">${esc(l.cargo)}</span>${l.achados.length ? l.achados.map(p => `<span>${esc(fone(p.whats))}</span>`).join('') : '<span>Ainda não se cadastrou no app</span>'}</span>
          ${l.achados.length ? `<span class="xwas">${l.achados.map(p => botaoWa(p, l.achados.length > 1 ? primeiro(p.nome) : 'WhatsApp')).join('')}</span>` : ''}
        </li>`).join('')}</ul>`
        : `<p class="mut">${ps.length || conhecidos.has(d) ? 'O líder será cadastrado aqui em breve.' : 'Este departamento não está na lista de líderes 2027.'}</p>`;
      const memHtml = membros.length ? `<ul class="xcont">${membros.map(({ p, funcao }) => `<li>
          <span class="av">${fotoOk(p.foto) ? `<img src="${esc(p.foto)}" alt="" loading="lazy">` : esc(primeiro(p.nome).slice(0, 1))}</span>
          <span class="xcn"><b>${esc(p.nome)}</b>${funcao ? `<span class="xfn">${esc(funcao)}</span>` : ''}<span>${esc(fone(p.whats))}</span></span>
          ${botaoWa(p, 'WhatsApp')}
        </li>`).join('')}</ul>`
        : '<p class="mut">Ninguém da equipe se cadastrou ainda. Os membros entram aqui fazendo o cadastro em <a href="#perfil">Meu perfil</a> e escolhendo este departamento.</p>';
      const aberto = q || st.eqAb.has(d);
      return `<details class="ld xeq" data-eq="${esc(d)}"${aberto ? ' open' : ''}><summary><span>${esc(d)}</span><small>${membros.length ? membros.length + (membros.length === 1 ? ' membro' : ' membros') : ''}</small></summary>
        <div class="xeqc"><h5>${lideres.length > 1 ? 'Liderança' : 'Líder'}</h5>${lidHtml}<h5>Equipe</h5>${memHtml}</div></details>`;
    }).join('');
    return blocos ? `<div class="xeqg"><h4>${esc(g)}</h4>${blocos}</div>` : '';
  }).join('');
  const filtros = `<div class="xfil xfil1"><label class="f">Buscar departamento, pessoa ou função<input type="search" id="pqbus" value="${esc(st.pq)}" placeholder="Ex.: Desbravadores"></label></div>`;
  return t + filtros + (nVis ? html : '<p class="empty">Nada encontrado com essa busca.</p>');
}
// Líder que já se cadastrou no app aparece com a foto do cadastro; sem cadastro (ou sem foto), usa a de lideres/
const fotoLider = l => l.achados.length === 1 && fotoOk(l.achados[0].foto) ? `<img src="${esc(l.achados[0].foto)}" alt="" loading="lazy">` : l.foto ? `<img src="lideres/${esc(l.foto)}.jpg" alt="" loading="lazy" onerror="this.replaceWith(this.dataset.ini)" data-ini="${esc(primeiro(l.n).slice(0, 1))}">` : esc(primeiro(l.n).slice(0, 1));

// ---------- Aprovações (Gisely) ----------
function telaAprov() {
  const t = topo('Aprovações', 'Área de controle da Gisely: cadastros de perfil, eventos e escalas esperando análise.');
  if (st.semConfig) return t + SEMCONFIG;
  if (st.user === undefined) return t + carregando();
  if (!st.user || !st.admin) return t + `<div class="xcx"><p>Esta área é só para quem aprova os cadastros (Gisely · Programação).</p>${st.user ? '' : '<a class="xbt" href="#perfil">Entrar</a>'}</div>`;
  const pend = st.perfis.filter(p => p.status === 'pendente').sort((a, b) => tms(a.atualizadoEm) - tms(b.atualizadoEm));
  const pev = [...st.pendEv].sort((a, b) => String(a.data).localeCompare(String(b.data)));
  const pes = [...st.pendEsc].sort((a, b) => tms(a.criadoEm) - tms(b.criadoEm));
  const decP = st.perfis.filter(p => p.status !== 'pendente').sort((a, b) => String(a.nome).localeCompare(String(b.nome)));
  const aba = st.aprTab || (pend.length ? 'p' : pev.length ? 'e' : pes.length ? 's' : 'p');
  const tab = (k, nome, n) => `<button type="button" role="tab" id="atab-${k}" aria-selected="${aba === k}" data-x="aba:${k}">${nome}${n ? ` <span class="cnt">${n}</span>` : ''}</button>`;
  let corpo;
  if (aba === 'p') corpo = `<h3 class="xh3">Cadastros de perfil em análise <span class="cnt">${pend.length}</span></h3>
  ${pend.length ? pend.map(cardPerfil).join('') : '<p class="empty">Nenhum cadastro esperando análise.</p>'}
  <details class="xhist"><summary>Perfis já analisados (${decP.length})</summary>
    ${decP.length ? `<ul class="xlist">${decP.map(p => `<li><div class="xlh"><b>${esc(p.nome)}</b>${selo(p.status)}</div>${cargosHtml(p)}<span>${esc(fone(p.whats))}</span>
      <div class="xbts"><a class="xbt" target="_blank" rel="noopener" href="${esc(wa(p.whats, msgPerfil(p)))}">WhatsApp</a>${p.status === 'aprovado' ? `<button type="button" class="xbt" data-x="volta:${esc(p.id)}">Voltar para análise</button>` : ''}</div></li>`).join('')}</ul>` : '<p class="empty">Nenhum ainda.</p>'}
  </details>`;
  else if (aba === 'e') corpo = `<h3 class="xh3">Eventos e atividades em análise <span class="cnt">${pev.length}</span></h3>
  ${pev.length ? pev.map(cardEvento).join('') : '<p class="empty">Nenhum evento esperando análise.</p>'}
  <details class="xhist"><summary>Eventos já analisados (últimos ${st.decEv.length})</summary>
    ${st.decEv.length ? `<ul class="xlist">${st.decEv.map(e => `<li><div class="xlh"><b>${esc(e.titulo)}</b>${selo(e.status)}</div><span>${esc(dLonga(e.data))}${e.hora ? ' · ' + esc(e.hora) : ''} · ${esc(localTxt(e))}</span><span>${tipoEv(e) ? esc(tipoEv(e)) + ' · ' : ''}${esc(e.dept)} · por ${esc(e.autor)}</span>
      <div class="xbts">${e.autorWhats ? `<a class="xbt" target="_blank" rel="noopener" href="${esc(wa(e.autorWhats, msgEvento(e)))}">WhatsApp</a>` : ''}${e.status === 'aprovado' ? `<button type="button" class="xbt" data-x="tira:${esc(e.id)}">Tirar da agenda</button>` : ''}</div></li>`).join('')}</ul>` : '<p class="empty">Nenhum ainda.</p>'}
  </details>`;
  else corpo = `<h3 class="xh3">Escalas enviadas pelos líderes <span class="cnt">${pes.length}</span></h3>
  <p class="mut">Confira as linhas que vão para a aba Escalas (o app tenta preencher pelo texto ou pelo PDF), ajuste o que precisar e aprove.</p>
  ${pes.length ? pes.map(cardEscala).join('') : '<p class="empty">Nenhuma escala esperando análise.</p>'}
  <details class="xhist"${st.decEsc.some(e => st.abertos.has('n:' + e.id)) ? ' open' : ''}><summary>Escalas já analisadas (últimas ${st.decEsc.length})</summary>
    ${st.decEsc.length ? `<ul class="xlist">${st.decEsc.map(e => `<li><div class="xlh"><b>${esc(tituloEsc(e))}</b>${selo(e.status)}</div><span>por ${esc(e.autor)}${e.status === 'aprovado' && e.linhas ? ` · ${e.linhas} ${e.linhas === 1 ? 'linha' : 'linhas'} na aba Escalas` : ''}</span>${e.status === 'recusado' && e.motivo ? `<span>Motivo: ${esc(e.motivo)}</span>` : ''}
      <div class="xbts">${e.autorWhats ? `<a class="xbt" target="_blank" rel="noopener" href="${esc(wa(e.autorWhats, msgEscala(e)))}">WhatsApp</a>` : ''}${e.status === 'aprovado' ? `<button type="button" class="xbt" data-x="abre:n:${esc(e.id)}">${st.notasApp[e.id] ? 'Editar a observação' : 'Pôr observação'}</button><button type="button" class="xbt" data-x="tiraEsc:${esc(e.id)}">Tirar das Escalas</button>` : ''}</div>${e.status === 'aprovado' && st.abertos.has('n:' + e.id) ? editaNota(e) : ''}</li>`).join('')}</ul>` : '<p class="empty">Nenhuma ainda.</p>'}
  </details>`;
  return t + (st.msgAdm ? `<div class="xst ok" role="status">${st.msgAdm}</div>` : '') + `
  <div class="stabs xatabs" role="tablist" aria-label="Tipo de aprovação">${tab('p', 'Perfis', pend.length)}${tab('e', 'Eventos', pev.length)}${tab('s', 'Escalas', pes.length)}</div>
  ${corpo}`;
}
const tms = t => (t && t.toMillis ? t.toMillis() : 0);
const msgPerfil = p => p.status === 'aprovado'
  ? `Olá, ${p.nome.split(' ')[0]}! Seu cadastro no app da Igreja Adventista de Botafogo foi aprovado. Agora você já pode cadastrar eventos e atividades pelo app, na área "Cadastrar evento".`
  : p.status === 'recusado' ? `Olá, ${p.nome.split(' ')[0]}! Analisei seu cadastro no app da Igreja Adventista de Botafogo e ele precisa de um ajuste${p.motivo ? ': ' + p.motivo : ''}. Você pode corrigir em "Meu perfil".`
  : `Olá, ${p.nome.split(' ')[0]}! Recebi seu cadastro no app da Igreja Adventista de Botafogo.`;
const msgEvento = e => e.status === 'aprovado'
  ? `Olá, ${String(e.autor).split(' ')[0]}! O evento "${e.titulo}" (${dLonga(e.data)}) foi aprovado e já está na agenda da igreja.`
  : e.status === 'recusado' ? `Olá, ${String(e.autor).split(' ')[0]}! Sobre o evento "${e.titulo}" (${dLonga(e.data)}): ele não foi aprovado${e.motivo ? '. Motivo: ' + e.motivo : ''}.`
  : `Olá, ${String(e.autor).split(' ')[0]}! Recebi o pedido do evento "${e.titulo}" (${dLonga(e.data)}).`;
const escDe = e => `escala de ${e.dept}${e.mes ? ' (' + mesTxt(e.mes) + ')' : ''}`;
const msgEscala = e => e.status === 'aprovado'
  ? `Olá, ${primeiro(e.autor)}! A ${escDe(e)} foi aprovada e já está na aba Escalas do app da igreja.`
  : e.status === 'recusado' ? `Olá, ${primeiro(e.autor)}! Sobre a ${escDe(e)}: ela não foi aprovada${e.motivo ? '. Motivo: ' + e.motivo : ''}. Pode ajustar e me mandar de novo?`
  : `Olá, ${primeiro(e.autor)}! Recebi a ${escDe(e)}.`;
const editaNota = e => `<div class="xmot">${e.obs ? `<p class="mut">No envio, a pessoa escreveu em observações: “${esc(e.obs)}”</p>` : ''}<label class="f">Observações que aparecem na escala<textarea id="mot-n-${esc(e.id)}" rows="3" maxlength="3000" placeholder="Ex.: A recepção começa às 9h.">${esc((st.notasApp[e.id] || {}).nota || '')}</textarea></label><div class="xbts"><button type="button" class="pri xbt" data-x="salvaNota:n:${esc(e.id)}">Salvar observação</button><button type="button" class="xlink" data-x="abre:n:${esc(e.id)}">Cancelar</button></div></div>`;
function recusa(k, id) {
  if (!st.abertos.has(k + ':' + id)) return `<button type="button" class="xbt" data-x="abre:${k}:${esc(id)}">Não aprovar</button>`;
  return `<div class="xmot"><label class="f">Motivo (aparece para a pessoa)<textarea id="mot-${k}-${esc(id)}" rows="2"></textarea></label><div class="xbts"><button type="button" class="xbt no" data-x="recusa:${k}:${esc(id)}">Confirmar: não aprovar</button><button type="button" class="xlink" data-x="abre:${k}:${esc(id)}">Cancelar</button></div></div>`;
}
const cardPerfil = p => `<article class="xcard">
  <div class="pcard"><span class="av g">${fotoOk(p.foto) ? `<img src="${esc(p.foto)}" alt="Foto de ${esc(p.nome)}">` : ''}</span>
  <div><b>${esc(p.nome)}</b>${cargosHtml(p)}<span>Nascimento: ${esc(dBr(p.nasc))}</span><span>WhatsApp: <a target="_blank" rel="noopener" href="${esc(wa(p.whats, msgPerfil(p)))}">${esc(fone(p.whats))}</a></span>${p.email ? `<span>${esc(p.email)}</span>` : ''}</div></div>
  <div class="xbts"><button type="button" class="pri xbt" data-x="aprova:p:${esc(p.id)}">Aprovar cadastro</button>${recusa('p', p.id)}</div>
</article>`;
const cardEvento = e => { const it = jaNoDia(e.data, e.id); return `<article class="xcard">
  <div class="xlh"><b class="xt">${esc(e.titulo)}</b></div>
  <dl class="xdl"><dt>Tipo</dt><dd>${esc(tipoEv(e) || 'Não informado')}</dd><dt>Data</dt><dd>${esc(dLonga(e.data))}${e.hora ? ' · ' + esc(e.hora) : ''}</dd><dt>Local</dt><dd>${esc(localTxt(e))}</dd><dt>Departamento</dt><dd>${esc(e.dept)}</dd>
  <dt>Pedido por</dt><dd>${esc(e.autor)}${e.autorWhats ? ` · <a target="_blank" rel="noopener" href="${esc(wa(e.autorWhats, msgEvento(e)))}">${esc(fone(e.autorWhats))}</a>` : ''}</dd>
  ${e.obs ? `<dt>Observações</dt><dd class="pre">${esc(e.obs)}</dd>` : ''}</dl>
  <div class="xdia"><p>${it.length ? 'Nesse dia já tem:' : 'Nada mais marcado nesse dia.'}</p>${it.length ? itensDia(it) : ''}</div>
  <div class="xbts"><button type="button" class="pri xbt" data-x="aprova:e:${esc(e.id)}">Aprovar e pôr na agenda</button>${recusa('e', e.id)}</div>
</article>`; };

// Linhas da escala (editáveis pela Gisely antes de aprovar)
const linhasDe = e => st.linhas[e.id] ??= lerEscala(e.texto, e.mes);
// Observações que vão aparecer na escala: o que a pessoa escreveu em "Observações" + as frases achadas no texto
const juntaNotas = (...l) => { const v = new Set(); return l.join('\n').split(/\r?\n/).map(x => x.trim()).filter(x => x && !v.has(semAcento(x)) && v.add(semAcento(x))).join('\n').slice(0, 3000); };
const notaDe = e => st.notaEsc[e.id] ??= juntaNotas(e.obs || '', ...(linhasDe(e).notas || []));
function cardEscala(e) {
  const L = linhasDe(e), dep = st.deptEsc[e.id] ?? e.dept, id = esc(e.id), url = st.pdfUrl[e.id];
  const cultos = painel().cultos ? painel().cultos() : [], deps = [...new Set([...(painel().deptsEscala ? painel().deptsEscala() : []), e.dept])];
  return `<article class="xcard">
  <div class="xlh"><b class="xt">${esc(tituloEsc(e))}</b></div>
  <dl class="xdl"><dt>Enviada por</dt><dd>${esc(e.autor)}${e.autorWhats ? ` · <a target="_blank" rel="noopener" href="${esc(wa(e.autorWhats, msgEscala(e)))}">${esc(fone(e.autorWhats))}</a>` : ''}</dd>
  ${tms(e.criadoEm) ? `<dt>Enviada em</dt><dd>${esc(dLonga(ymd(new Date(tms(e.criadoEm)))))}</dd>` : ''}
  ${e.obs ? `<dt>Observações</dt><dd class="pre">${esc(e.obs)}</dd>` : ''}</dl>
  ${e.texto ? `<div class="xesct"><span class="lb">Escala digitada</span><pre>${esc(e.texto)}</pre></div>` : ''}
  ${e.pdfPartes ? `<div class="xpdfa"><span><b>PDF: ${esc(e.pdfNome || 'escala.pdf')}</b><small>${esc(tamTxt(e.pdfTam || 0))}</small></span>
    ${url ? `<a class="xbt" href="${esc(url)}" target="_blank" rel="noopener">Abrir o PDF</a><a class="xbt" href="${esc(url)}" download="${esc(e.pdfNome || 'escala.pdf')}">Baixar</a><button type="button" class="xbt" data-x="lerPdf:${id}">Preencher as linhas pelo PDF</button>`
      : `<button type="button" class="xbt" data-x="pdf:${id}">Carregar o PDF</button>`}</div>${st.pdfMsg[e.id] ? `<p class="mut" role="status">${esc(st.pdfMsg[e.id])}</p>` : ''}` : ''}
  <div class="xlin">
    <h4>O que vai para a aba Escalas <span class="cnt">${L.length}</span></h4>
    <label class="f">Departamento<input id="ldep-${id}" list="dl-deps" data-ld="${id}" value="${esc(dep)}"></label>
    <datalist id="dl-deps">${deps.map(d => `<option value="${esc(d)}">`).join('')}</datalist><datalist id="dl-cultos">${cultos.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
    ${L.length ? `<ol>${L.map((l, i) => `<li>
      <label class="f">Data<input type="date" id="l-${id}-${i}-data" data-l="${id}:${i}:data" value="${esc(l.data)}"></label>
      <label class="f">Culto<input id="l-${id}-${i}-culto" list="dl-cultos" data-l="${id}:${i}:culto" value="${esc(l.culto)}"></label>
      <label class="f">Função<input id="l-${id}-${i}-funcao" data-l="${id}:${i}:funcao" value="${esc(l.funcao)}" placeholder="Ex.: Recepção da porta"></label>
      <label class="f">Pessoa(s)<input id="l-${id}-${i}-pessoa" data-l="${id}:${i}:pessoa" value="${esc(l.pessoa)}"></label>
      <button type="button" class="xbt2 xobs" data-x="obsLin:${id}:${i}" aria-label="Passar a linha ${i + 1} para as observações">Não é pessoa: passar para as observações</button>
      <button type="button" class="xlink" data-x="rmLin:${id}:${i}" aria-label="Remover a linha ${i + 1}">Remover</button></li>`).join('')}</ol>`
      : `<p class="empty">${e.texto ? 'Não consegui ler as linhas pelo texto. ' : ''}${e.pdfPartes ? 'Carregue o PDF e toque em “Preencher as linhas pelo PDF”, ou ' : ''}adicione as linhas olhando a escala.</p>`}
    <div class="xbts"><button type="button" class="xbt2" data-x="addLin:${id}">+ Adicionar linha</button>${e.texto ? `<button type="button" class="xlink" data-x="relin:${id}">Ler o texto de novo</button>` : ''}</div>
    <label class="f">Observações que aparecem na escala<textarea id="nota-${id}" data-ln="${id}" rows="3" maxlength="3000" placeholder="Ex.: A recepção começa às 9h.">${esc(notaDe(e))}</textarea></label>
    <small class="mut">Os líderes veem este texto junto da escala. Apague o que for só para você.</small>
  </div>
  <p class="xerr" id="lerr-${id}" role="alert"></p>
  <div class="xbts"><button type="button" class="pri xbt" data-x="aprova:s:${id}">Aprovar e pôr nas Escalas</button>${recusa('s', e.id)}</div>
</article>`;
}

// ---------- Marcadores na tela de Início e avisos ----------
function marcadores() {
  const nA = st.admin ? st.perfis.filter(p => p.status === 'pendente').length + st.pendEv.length + st.pendEsc.length : 0;
  for (const id of ['tapr', 'mapr']) { const n = document.getElementById(id); if (n) n.hidden = !st.admin; }
  const na = $('#napr'); if (na) na.textContent = nA || '';
  const np = $('#nperfil'); if (np) np.textContent = st.avisos.length || '';
  const av = $('#avcad');
  if (av) {
    av.hidden = !st.avisos.length;
    av.innerHTML = st.avisos.map(a => `<div class="xav ${a.ok ? 'ok' : 'no'}"><a href="#perfil">${esc(a.t)}<small>${esc(a.b)}</small></a><button type="button" data-x="okav:${esc(a.id)}" aria-label="Fechar aviso">×</button></div>`).join('');
  }
}

async function notifica(t, b) {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    const o = { body: b, icon: 'icones/icone-192.png', badge: 'icones/icone-192.png', tag: t + b, data: { url: './#perfil' } };
    if (r) await r.showNotification(t, o); else new Notification(t, o);
  } catch {}
}

// Mudança de situação de um cadastro ou evento da própria pessoa: guarda o aviso e notifica
function mudou(chave, status, decidido, t, b) {
  const k = 'cad-st:' + chave, antes = ls.get(k);
  ls.set(k, status);
  if (antes === status || status === 'pendente') return;
  if (antes === null && Date.now() - tms(decidido) > 7 * 864e5) return; // decisão antiga vista num aparelho novo
  const id = chave + ':' + status;
  if (!st.avisos.some(a => a.id === id)) { st.avisos.push({ id, t, b, ok: status === 'aprovado' }); lsJ.set('cad-avisos', st.avisos); }
  notifica(t, b);
}

// Para a Gisely: avisa quando chega algo novo para aprovar
function novosParaAprovar() {
  const ids = [...st.perfis.filter(p => p.status === 'pendente').map(p => 'p' + p.id + tms(p.atualizadoEm)), ...st.pendEv.map(e => 'e' + e.id), ...st.pendEsc.map(e => 's' + e.id)];
  const vistos = lsJ.get('cad-vistos', null);
  lsJ.set('cad-vistos', ids);
  if (!vistos) return;
  const novos = ids.filter(i => !vistos.includes(i));
  if (novos.length) notifica('Aprovações', novos.length === 1 ? 'Chegou 1 novo pedido para analisar.' : `Chegaram ${novos.length} novos pedidos para analisar.`);
}

// ---------- Firebase ----------
const paraPainel = e => ({ id: 'cad-' + e.id, titulo: e.titulo, tipo: e.tipo || '', tipoOutro: e.tipoOutro || '', culto: e.culto || '', data: e.data, hora: e.hora || '', local: e.local || '', dept: e.dept || '', obs: e.obs || '', div: {}, origem: 'cadastro' });

async function iniciar() {
  if (st.semConfig) { st.user = null; return rota(); }
  try {
    const [ap, au, fs] = await Promise.all([import(FBURL + 'firebase-app.js'), import(FBURL + 'firebase-auth.js'), import(FBURL + 'firebase-firestore.js')]);
    A = au; F = fs;
    const app = ap.initializeApp(firebaseConfig);
    auth = A.getAuth(app);
    // Guarda uma cópia no aparelho para os líderes abrirem o app mesmo sem internet
    try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); } catch { db = F.getFirestore(app); }
  } catch { st.erroInicio = true; st.user = null; return rota(); }
  // Ponte para programacao.js (programação dos cultos editável só pela administradora)
  window.cadastro = { F, db, get admin() { return st.admin; }, get user() { return st.user; }, get nivel() { return st.nivel; } };
  dispatchEvent(new Event('cadastro:pronto'));
  A.onAuthStateChanged(auth, u => {
    ouvintes.forEach(f => f()); ouvintes = [];
    Object.assign(st, { user: u || null, perfil: u ? undefined : null, admin: false, adminVisto: !u, minhas: [], perfis: [], lista: [], listaOn: false, pendEv: [], decEv: [], editando: false, dP: {}, diaPend: {}, minhasEsc: [], pendEsc: [], decEsc: [], dS: {}, pdf: null, enviadoEsc: null, linhas: {}, notaEsc: {}, deptEsc: {} });
    if (u) ouvir(u);
    dispatchEvent(new Event('cadastro:admin'));
    desenha();
  });
  rota();
}

function ouvir(u) {
  const on = (ref, ok) => ouvintes.push(F.onSnapshot(ref, ok, () => {}));
  on(F.doc(db, 'perfis', u.uid), s => {
    st.perfil = s.exists() ? { ...s.data(), id: s.id } : null;
    if (st.perfil && st.perfil.status === 'aprovado' && !st.listaOn && auth.currentUser === u) {
      st.listaOn = true;
      on(F.query(F.collection(db, 'perfis'), F.where('status', '==', 'aprovado')), s2 => { st.lista = s2.docs.map(d => ({ ...d.data(), id: d.id })); desenha(); });
    }
    if (st.perfil) mudou('perfil:' + u.uid, st.perfil.status, st.perfil.decididoEm,
      st.perfil.status === 'aprovado' ? 'Cadastro aprovado!' : 'Cadastro não aprovado',
      st.perfil.status === 'aprovado' ? 'A área da liderança já está liberada no app.' : 'Abra “Meu perfil” para ver o motivo e corrigir.');
    desenha();
  });
  on(F.query(F.collection(db, 'solicitacoes'), F.where('uid', '==', u.uid)), s => {
    st.minhas = s.docs.map(d => ({ ...d.data(), id: d.id }));
    for (const e of st.minhas) mudou('ev:' + e.id, e.status, e.decididoEm,
      e.status === 'aprovado' ? 'Evento aprovado!' : 'Evento não aprovado',
      e.status === 'aprovado' ? `“${e.titulo}” foi aprovado e já está na agenda da igreja.` : `“${e.titulo}” não foi aprovado. Veja o motivo em “Meu perfil”.`);
    desenha();
  });
  on(F.query(F.collection(db, 'escalas_envios'), F.where('uid', '==', u.uid)), s => {
    st.minhasEsc = s.docs.map(d => ({ ...d.data(), id: d.id }));
    for (const e of st.minhasEsc) mudou('esc:' + e.id, e.status, e.decididoEm,
      e.status === 'aprovado' ? 'Escala aprovada!' : 'Escala não aprovada',
      e.status === 'aprovado' ? `${tituloEsc(e)} foi aprovada e já está na aba Escalas.` : `${tituloEsc(e)} não foi aprovada. Veja o motivo em “Meu perfil”.`);
    desenha();
  });
  F.getDoc(F.doc(db, 'admins', u.uid)).then(s => {
    if (auth.currentUser !== u) return;
    st.adminVisto = true;
    if (!s.exists()) return desenha();
    st.admin = true;
    dispatchEvent(new Event('cadastro:admin'));
    on(F.collection(db, 'perfis'), s => { st.perfis = s.docs.map(d => ({ ...d.data(), id: d.id })); novosParaAprovar(); desenha(); });
    on(F.query(F.collection(db, 'solicitacoes'), F.where('status', '==', 'pendente')), s => { st.pendEv = s.docs.map(d => ({ ...d.data(), id: d.id })); novosParaAprovar(); desenha(); });
    on(F.query(F.collection(db, 'solicitacoes'), F.orderBy('decididoEm', 'desc'), F.limit(40)), s => { st.decEv = s.docs.map(d => ({ ...d.data(), id: d.id })); desenha(); });
    on(F.query(F.collection(db, 'escalas_envios'), F.where('status', '==', 'pendente')), s => { st.pendEsc = s.docs.map(d => ({ ...d.data(), id: d.id })); novosParaAprovar(); desenha(); });
    on(F.query(F.collection(db, 'escalas_envios'), F.orderBy('decididoEm', 'desc'), F.limit(40)), s => { st.decEsc = s.docs.map(d => ({ ...d.data(), id: d.id })); desenha(); });
    desenha();
  }).catch(() => { if (auth.currentUser === u) { st.adminVisto = true; desenha(); } });
}

// ---------- Quem vê o quê ----------
// membro: só os canais oficiais e a Agenda oficial (sem login ou com cadastro ainda não aprovado)
// lider: + tudo da liderança (cadastro aprovado)
// admin: + Controle da Gisely (quem está em admins/)
// Esconder na tela é só aparência: quem protege os dados são as regras do firestore.rules.
const NIVEIS = ['membro', 'lider', 'admin'];
function calculaNivel() {
  if (st.semConfig) return 'membro';
  if (st.erroInicio || st.user === undefined) return null;
  if (!st.user) return 'membro';
  if (st.admin) return 'admin';
  if (st.perfil === undefined) return null;
  if (st.perfil && st.perfil.status === 'aprovado') return 'lider';
  return st.adminVisto ? 'membro' : null;
}
function confereNivel() {
  const n = calculaNivel();
  if (!n || n === st.nivel) return;
  const antes = st.nivel;
  st.nivel = n;
  ls.set('nivel', n);
  // Perdeu acesso (saiu da conta ou cadastro voltou para análise): recomeça do zero para não sobrar dado na memória
  if (antes && NIVEIS.indexOf(n) < NIVEIS.indexOf(antes)) { location.replace('#inicio'); return location.reload(); }
  document.documentElement.dataset.nivel = n;
  if (n !== 'membro') lideranca();
  if (n === 'admin') controle();
  dispatchEvent(new Event('cadastro:nivel'));
}
const lerJson = s => { try { return s.exists() ? JSON.parse(s.data().json || '{}') : null; } catch { return null; } };
function lideranca() {
  if (st.lidOn) return;
  st.lidOn = true;
  F.onSnapshot(F.doc(db, 'painel', 'dados'), s => { const c = lerJson(s); if (c) painel().carregar && painel().carregar(c); }, () => {});
  // Ajustes da Gisely nos eventos (horário, local, etc.): valem para todos os líderes
  F.onSnapshot(F.collection(db, 'eventos_ajustes'), s => {
    st.ajustes = {};
    for (const d of s.docs) { const x = d.data(); if (x.ref) st.ajustes[x.ref] = x; }
    if (painel().ajustesEv) painel().ajustesEv(st.ajustes);
  }, () => {});
  // Eventos aprovados: entram na agenda dos líderes
  F.onSnapshot(F.collection(db, 'eventos_app'), s => {
    st.aprovados = s.docs.map(d => ({ ...d.data(), id: d.id }));
    painel().eventosExtra(st.aprovados.map(paraPainel));
    if (atual() === 'novo-evento' || atual() === 'aprovacoes') desenha();
  }, () => {});
  // Comunicação: o que já foi enviado do plano de divulgação e o checklist (iguais para todos os líderes)
  F.onSnapshot(F.collection(db, 'comunicacao_feito'), s => {
    const m = {};
    for (const d of s.docs) { const x = d.data(); m[d.id] = { feito: !!x.feito, por: x.por || '', em: x.em && x.em.toMillis ? x.em.toMillis() : null }; }
    if (painel().feitos) painel().feitos(m);
  }, () => {});
  // Ajustes da Gisely nas escalas (nome trocado, data corrigida, linha apagada ou criada): valem para todos os líderes
  F.onSnapshot(F.collection(db, 'escalas_ajustes'), s => {
    st.ajustesEsc = {};
    for (const d of s.docs) { const x = d.data(); if (x.ref) st.ajustesEsc[x.ref] = x; }
    if (painel().ajustesEsc) painel().ajustesEsc(st.ajustesEsc);
  }, () => {});
  // Escalas aprovadas: entram na aba Escalas dos líderes
  F.onSnapshot(F.collection(db, 'escalas_app'), s => {
    st.notasApp = {};
    for (const d of s.docs) { const x = d.data(); if (x.nota) st.notasApp[x.envio] = x; }
    if (painel().notasEsc) painel().notasEsc(Object.values(st.notasApp).map(x => ({ dept: x.dept || '', meses: Array.isArray(x.meses) ? x.meses : [], nota: x.nota })));
    if (painel().escalasExtra) painel().escalasExtra(s.docs.filter(d => !d.data().nota).map(d => { const x = d.data(); return { id: 'app-' + d.id, data: x.data, culto: x.culto || '', dept: x.dept || '', funcao: x.funcao || '', pessoa: x.pessoa || '', origem: 'app' }; }));
  }, () => {});
}
function controle() {
  if (st.ctrlOn) return;
  st.ctrlOn = true;
  F.onSnapshot(F.doc(db, 'painel', 'controle'), s => { const c = lerJson(s); if (c) painel().carregar && painel().carregar(c); }, () => {});
  // Só a Gisely marca o que já foi enviado nos planos de divulgação e o checklist
  if (painel().marcador) painel().marcador((plano, item, feito) => {
    const lim = (v, n) => String(v ?? '').slice(0, n);
    const por = lim((st.perfil && st.perfil.nome) || (st.user && st.user.displayName) || (st.admin ? 'Gisely' : ''), 150);
    return F.setDoc(F.doc(db, 'comunicacao_feito', lim(plano, 100) + '__' + lim(item, 60)), { plano: lim(plano, 100), item: lim(item, 60), feito: !!feito, por, em: F.serverTimestamp() });
  });
  // Lembretes e atividades: checklist só da Gisely (itens criados no app, vindos de Igreja no mundo, e o que já foi resolvido)
  F.onSnapshot(F.collection(db, 'lembretes_gisely'), s => {
    if (painel().lembretes) painel().lembretes(s.docs.map(d => ({ ...d.data(), id: d.id, em: null })));
  }, () => {});
  if (painel().lembreteH) painel().lembreteH({
    salvar: (id, x) => {
      const lim = (v, n) => String(v ?? '').slice(0, n);
      const prazo = /^\d{4}-\d{2}-\d{2}$/.test(x.prazo || '') ? x.prazo : '';
      const limpo = { texto: lim(x.texto, 1000), nota: lim(x.nota, 3000), prazo, prio: x.prio === 'Alta' ? 'Alta' : 'Normal', feito: !!x.feito,
        origem: ['noticia', 'agenda', 'manual', 'recado'].includes(x.origem) ? x.origem : 'manual', ref: lim(x.ref, 300), fonte: lim(x.fonte, 1000), criado: lim(x.criado, 40), em: F.serverTimestamp() };
      return F.setDoc(id ? F.doc(db, 'lembretes_gisely', id) : F.doc(F.collection(db, 'lembretes_gisely')), limpo);
    },
    apagar: id => F.deleteDoc(F.doc(db, 'lembretes_gisely', id))
  });
  // A Gisely edita, cria e apaga eventos direto na aba Eventos
  if (painel().editorEv) painel().editorEv({
    salvar: (id, ev) => {
      const ref = id || 'adm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const lim = (v, n) => String(v ?? '').slice(0, n);
      const limpo = { titulo: lim(ev.titulo, 200), tipo: lim(ev.tipo, 40), tipoOutro: lim(ev.tipoOutro, 100), culto: lim(ev.culto, 60), data: lim(ev.data, 10), dataFim: lim(ev.dataFim, 10), hora: lim(ev.hora, 5), local: lim(ev.local, 200), dept: lim(ev.dept, 150), obs: lim(ev.obs, 5000), div: ev.div && typeof ev.div === 'object' ? ev.div : {} };
      return F.setDoc(F.doc(db, 'eventos_ajustes', docAjuste(ref)), { ref, ev: limpo, apagado: false, novo: !id || !!(st.ajustes[ref] && st.ajustes[ref].novo), em: F.serverTimestamp() });
    },
    apagar: (id, ev) => F.setDoc(F.doc(db, 'eventos_ajustes', docAjuste(id)), { ...(st.ajustes[id] || { ref: id, ev: {}, novo: false }), ref: id, apagado: true, em: F.serverTimestamp() }),
    desfaz: id => F.updateDoc(F.doc(db, 'eventos_ajustes', docAjuste(id)), { apagado: false })
  });
  // A Gisely corrige, cria e apaga linhas de escala direto na aba Escalas (sem apagar a escala inteira)
  if (painel().editorEsc) painel().editorEsc({
    salvar: (id, x) => {
      const ref = id || 'adm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const lim = (v, n) => String(v ?? '').slice(0, n);
      const limpo = { data: lim(x.data, 10), culto: lim(x.culto, 100), dept: lim(x.dept, 150), funcao: lim(x.funcao, 150), pessoa: lim(x.pessoa, 300) };
      const aj = (st.ajustesEsc || {})[ref];
      return F.setDoc(F.doc(db, 'escalas_ajustes', docAjuste(ref)), { ref, esc: limpo, apagado: false, novo: !id || !!(aj && aj.novo), em: F.serverTimestamp() });
    },
    apagar: id => F.setDoc(F.doc(db, 'escalas_ajustes', docAjuste(id)), { ...((st.ajustesEsc || {})[id] || { ref: id, esc: {}, novo: false }), ref: id, apagado: true, em: F.serverTimestamp() }),
    desfaz: id => F.updateDoc(F.doc(db, 'escalas_ajustes', docAjuste(id)), { apagado: false })
  });
}
// Id do evento vira nome de documento (sem barra, até 300 letras)
const docAjuste = id => String(id).replace(/[\/]/g, '_').replace(/^\.+/, '_').slice(0, 300);

const ERROS = {
  'auth/invalid-email': 'E-mail inválido.', 'auth/missing-password': 'Digite a senha.', 'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/email-already-in-use': 'Já existe uma conta com esse e-mail. Use “Já tenho conta”.', 'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.', 'auth/user-not-found': 'Não existe conta com esse e-mail. Use “Criar conta”.',
  'auth/too-many-requests': 'Muitas tentativas. Espere alguns minutos e tente de novo.', 'auth/network-request-failed': 'Sem conexão com a internet.',
  'auth/popup-closed-by-user': '', 'auth/cancelled-popup-request': '', 'auth/popup-blocked': 'O navegador bloqueou a janela de login. Libere pop-ups ou use e-mail e senha.',
  'auth/unauthorized-domain': 'Este endereço ainda não foi autorizado no Firebase (veja o passo a passo de ativação).'
};
const erroTxt = e => (e && ERROS[e.code] !== undefined) ? ERROS[e.code] : 'Não deu certo. Tente de novo.';
const mostraErro = (id, t) => { const n = document.getElementById(id); if (n) n.textContent = t; };

// Foto: reduz para no máximo 480 px e JPEG, para caber no banco
function reduzFoto(arq) {
  return new Promise((ok, falha) => {
    const url = URL.createObjectURL(arq), img = new Image();
    img.onload = () => {
      const m = 480, k = Math.min(1, m / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      let q = .85, d = c.toDataURL('image/jpeg', q);
      while (d.length > 300000 && q > .4) { q -= .1; d = c.toDataURL('image/jpeg', q); }
      ok(d);
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(); };
    img.src = url;
  });
}

// ---------- Interações ----------
const cargosRascunho = () => (st.dP.cargos ??= (cargosDe(st.perfil).length ? cargosDe(st.perfil) : [{ dept: '', funcao: '' }]).map(c => ({ ...c })));
const mexeCargo = (i, k, v) => { const c = cargosRascunho(); if (c[i]) c[i][k] = v; };
document.addEventListener('input', e => {
  if (e.target.id === 'pqbus') { st.pq = e.target.value; return desenha(); }
  const dl = e.target.dataset.l, dd = e.target.dataset.ld;
  if (dd) { st.deptEsc[dd] = e.target.value; return; }
  if (e.target.dataset.ln) { st.notaEsc[e.target.dataset.ln] = e.target.value; return; }
  if (dl) { const [id, i, k] = dl.split(':'), l = (st.linhas[id] || [])[+i]; if (l) l[k] = e.target.value; return; }
  const f = e.target.closest('#fperfil,#fevento,#fescala'); if (!f || !e.target.name || e.target.type === 'file') return;
  const alvo = f.id === 'fperfil' ? st.dP : f.id === 'fescala' ? st.dS : st.dE;
  if (e.target.dataset.ci !== undefined) { mexeCargo(+e.target.dataset.ci, e.target.name === 'cdept' ? 'dept' : 'funcao', e.target.value); return; }
  if (e.target.name === 'whats') { const p = e.target.selectionStart === e.target.value.length; e.target.value = fone(e.target.value); if (p) e.target.selectionStart = e.target.selectionEnd = e.target.value.length; }
  alvo[e.target.name] = e.target.value;
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'pfoto' && t.files && t.files[0]) {
    try { st.dP.foto = await reduzFoto(t.files[0]); desenha(); } catch { mostraErro('perr', 'Não foi possível abrir essa imagem. Tente outra foto.'); }
    return;
  }
  if (t.id === 'spdf' && t.files && t.files[0]) {
    const arq = t.files[0];
    if (!/\.pdf$/i.test(arq.name) && arq.type !== 'application/pdf') return mostraErro('serr', 'Escolha um arquivo em PDF.');
    if (arq.size > PDF_MAX) return mostraErro('serr', `Esse PDF tem ${tamTxt(arq.size)}. O limite é 5 MB: mande pelo WhatsApp da Gisely ou diminua o arquivo.`);
    try { st.pdf = { nome: arq.name.slice(0, 200), tam: arq.size, b64: await lerArquivo(arq) }; desenha(); } catch { mostraErro('serr', 'Não foi possível abrir esse arquivo. Tente de novo.'); }
    return;
  }
  if (t.closest('#fescala') && t.name) { st.dS[t.name] = t.value; return; }
  if (t.closest('#fevento')) {
    if (t.name === 'local') { st.dE.locais = LOCAIS.filter(l => (l === t.value ? t.checked : st.dE.locais.includes(l))); desenha(); const n = t.value === 'Outro' && t.checked ? $('#eoutro') : document.getElementById(t.id); if (n) n.focus(); return; }
    if (t.name === 'tipo') { st.dE.tipo = t.value; desenha(); const n = t.value === 'Atividade dentro do culto' ? $('#eculto') : t.value === 'Outro' ? $('#etipooutro') : document.getElementById(t.id); if (n) n.focus(); return; }
    if (t.name === 'dept') st.dE.dept = t.value;
    if (t.name === 'data') { st.dE.data = t.value; const n = $('#edia'); if (n) n.innerHTML = t.value ? diaHtml(t.value) : ''; if (t.value) carregaDia(t.value); }
  }
  if (t.closest('#fperfil') && t.dataset.ci !== undefined) mexeCargo(+t.dataset.ci, t.name === 'cdept' ? 'dept' : 'funcao', t.value);
});

document.addEventListener('submit', async e => {
  const f = e.target;
  if (!['flog', 'fperfil', 'fevento', 'fescala'].includes(f.id)) return;
  e.preventDefault();
  const bt = f.querySelector('button.pri'); const tx = bt.textContent;
  const trava = on => { bt.disabled = on; bt.textContent = on ? 'Enviando…' : tx; };
  const val = n => (f.elements[n] ? f.elements[n].value.trim() : '');

  if (f.id === 'flog') {
    const mail = val('email'), s = f.elements.senha.value;
    if (!/^\S+@\S+\.\S+$/.test(mail)) return mostraErro('lerr', 'Digite um e-mail válido.');
    if (s.length < 6) return mostraErro('lerr', 'A senha precisa ter pelo menos 6 caracteres.');
    if (st.authModo === 'criar' && s !== f.elements.senha2.value) return mostraErro('lerr', 'As duas senhas não são iguais.');
    trava(true);
    try { await (st.authModo === 'criar' ? A.createUserWithEmailAndPassword : A.signInWithEmailAndPassword)(auth, mail, s); }
    catch (er) { mostraErro('lerr', erroTxt(er)); trava(false); }
    return;
  }

  if (f.id === 'fperfil') {
    const p = st.perfil || {}, d = st.dP;
    const foto = d.foto ?? p.foto, nome = val('nome'), nasc = val('nasc'), whats = digitos(val('whats'));
    const cargos = [...f.querySelectorAll('.xcr')].map(r => ({ dept: r.querySelector('select').value.trim(), funcao: r.querySelector('input').value.trim().slice(0, 150) }))
      .filter((c, i, a) => (c.dept || c.funcao) && a.findIndex(x => x.dept === c.dept) === i);
    const falta = [!fotoOk(foto) && 'a foto', nome.split(/\s+/).length < 2 && 'o nome completo', (!cargos.length || cargos.some(c => !c.dept)) && 'o departamento', (!cargos.length || cargos.some(c => !c.funcao)) && 'a função em cada departamento', !nasc && 'a data de nascimento', !/^\d{10,11}$/.test(whats) && 'o WhatsApp com DDD'].filter(Boolean);
    if (falta.length) return mostraErro('perr', 'Falta preencher: ' + falta.join(', ') + '.');
    if (nasc > hoje()) return mostraErro('perr', 'A data de nascimento não pode ser no futuro.');
    trava(true);
    try {
      await F.setDoc(F.doc(db, 'perfis', st.user.uid), {
        nome, foto, cargos, nasc, whats, email: st.user.email || '', status: 'pendente', motivo: '',
        criadoEm: p.criadoEm || F.serverTimestamp(), atualizadoEm: F.serverTimestamp()
      });
      st.editando = false; st.dP = {}; desenha(); scrollTo({ top: 0 });
    } catch { mostraErro('perr', 'Não foi possível salvar. Verifique a internet e tente de novo.'); trava(false); }
    return;
  }

  if (f.id === 'fescala') {
    const d = { dept: val('dept'), mes: val('mes'), texto: f.elements.texto.value.trim().slice(0, 20000), obs: val('obs').slice(0, 3000) }, pdf = st.pdf;
    const falta = [!d.dept && 'o departamento', !/^\d{4}-\d{2}$/.test(d.mes) && 'o mês da escala', !d.texto && !pdf && 'a escala (digite no campo ou carregue o PDF)'].filter(Boolean);
    if (falta.length) return mostraErro('serr', 'Falta preencher: ' + falta.join(', ') + '.');
    trava(true);
    try {
      const p = st.perfil, ref = F.doc(F.collection(db, 'escalas_envios')), lote = F.writeBatch(db);
      const partes = pdf ? Array.from({ length: Math.ceil(pdf.b64.length / PDF_PARTE) }, (_, i) => pdf.b64.slice(i * PDF_PARTE, (i + 1) * PDF_PARTE)) : [];
      lote.set(ref, { ...d, uid: st.user.uid, autor: p.nome, autorWhats: p.whats, pdfNome: pdf ? pdf.nome : '', pdfTam: pdf ? pdf.tam : 0, pdfPartes: partes.length, status: 'pendente', motivo: '', criadoEm: F.serverTimestamp() });
      partes.forEach((parte, i) => lote.set(F.doc(db, 'escalas_envios', ref.id, 'pdf', String(i)), { i, parte }));
      await lote.commit();
      st.enviadoEsc = tituloEsc(d); st.dS = {}; st.pdf = null; desenha(); scrollTo({ top: 0 });
    } catch { mostraErro('serr', 'Não foi possível enviar. Verifique a internet e tente de novo, ou mande pelo WhatsApp da Gisely.'); trava(false); }
    return;
  }

  if (f.id === 'fevento') {
    const tipo = st.dE.tipo || '', d = { titulo: val('titulo'), tipo, tipoOutro: tipo === 'Outro' ? val('tipoOutro') : '', culto: tipo === 'Atividade dentro do culto' ? val('culto') : '', dept: val('dept'), data: val('data'), hora: val('hora'), locais: [...st.dE.locais], localOutro: st.dE.locais.includes('Outro') ? val('localOutro') : '', obs: val('obs') };
    const falta = [!d.titulo && 'o nome do evento', !d.tipo && 'o tipo', d.tipo === 'Atividade dentro do culto' && !d.culto && 'em qual culto vai acontecer', d.tipo === 'Outro' && !d.tipoOutro && 'qual é o tipo', !d.dept && 'o departamento responsável', !d.data && 'a data', !/^\d{2}:\d{2}$/.test(d.hora) && 'o horário', !d.locais.length && 'o local', d.locais.includes('Outro') && !d.localOutro && 'a descrição do local'].filter(Boolean);
    if (falta.length) return mostraErro('eerr', 'Falta preencher: ' + falta.join(', ') + '.');
    if (d.data < hoje()) return mostraErro('eerr', 'Escolha uma data a partir de hoje.');
    trava(true);
    try {
      const p = st.perfil;
      await F.addDoc(F.collection(db, 'solicitacoes'), { ...d, uid: st.user.uid, autor: p.nome, autorDept: cargosDe(p).map(c => c.dept).join(', ').slice(0, 150), autorWhats: p.whats, status: 'pendente', motivo: '', criadoEm: F.serverTimestamp() });
      st.enviado = d.titulo; st.dE = { locais: [] }; desenha(); scrollTo({ top: 0 });
    } catch { mostraErro('eerr', 'Não foi possível enviar. Verifique a internet e tente de novo.'); trava(false); }
  }
});

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-x]'); if (!b) return;
  const [acao, k, id0] = b.dataset.x.split(':'); const id = id0 ?? k;
  if (acao === 'okav') { st.avisos = st.avisos.filter(a => a.id !== b.dataset.x.slice(5)); lsJ.set('cad-avisos', st.avisos); return marcadores(); }
  if (acao === 'modo') { st.authModo = k; return desenha(); }
  if (acao === 'google') {
    try { await A.signInWithPopup(auth, new A.GoogleAuthProvider()); } catch (er) { mostraErro('lerr', erroTxt(er)); }
    return;
  }
  if (acao === 'esqueci') {
    const mail = ($('#lmail') || {}).value || '';
    if (!/^\S+@\S+\.\S+$/.test(mail.trim())) return mostraErro('lerr', 'Digite seu e-mail no campo acima e toque de novo em “Esqueci minha senha”.');
    try { await A.sendPasswordResetEmail(auth, mail.trim()); mostraErro('lerr', 'Enviamos um e-mail para você criar uma nova senha. Confira também a caixa de spam.'); }
    catch (er) { mostraErro('lerr', erroTxt(er)); }
    return;
  }
  if (acao === 'sair') { st.authModo = 'entrar'; await A.signOut(auth); st.avisos = []; lsJ.set('cad-avisos', []); return; }
  if (acao === 'uid') { try { await navigator.clipboard.writeText(st.user.uid); b.textContent = 'Copiado!'; } catch { b.textContent = 'Selecione e copie o código'; } return; }
  if (acao === 'addc') { const c = cargosRascunho(); c.push({ dept: '', funcao: '' }); desenha(); const n = document.getElementById('pcd' + (c.length - 1)); if (n) n.focus(); return; }
  if (acao === 'rmc') { cargosRascunho().splice(+k, 1); return desenha(); }
  if (acao === 'editar') { st.editando = true; st.dP = {}; return desenha(); }
  if (acao === 'cancelaEd') { st.editando = false; st.dP = {}; return desenha(); }
  if (acao === 'outro') { st.enviado = null; return desenha(); }
  if (acao === 'outraEsc') { st.enviadoEsc = null; return desenha(); }
  if (acao === 'tiraPdf') { st.pdf = null; return desenha(); }
  if (acao === 'cancelaEsc') {
    if (!confirm('Cancelar o envio desta escala?')) return;
    try {
      const e2 = st.minhasEsc.find(x => x.id === id), lote = F.writeBatch(db);
      for (let i = 0; i < ((e2 && e2.pdfPartes) || 0); i++) lote.delete(F.doc(db, 'escalas_envios', id, 'pdf', String(i)));
      lote.delete(F.doc(db, 'escalas_envios', id)); await lote.commit();
    } catch { alert('Não foi possível cancelar agora.'); }
    return;
  }
  if (acao === 'notif') { try { await Notification.requestPermission(); } catch {} return desenha(); }
  if (acao === 'cancelaEv') {
    if (!confirm('Cancelar este pedido de evento?')) return;
    try { await F.deleteDoc(F.doc(db, 'solicitacoes', id)); } catch { alert('Não foi possível cancelar agora.'); }
    return;
  }
  if (!st.admin) return;
  if (acao === 'aba') { st.aprTab = k; st.msgAdm = ''; desenha(); const n = document.getElementById('atab-' + k); if (n) n.focus(); return; }
  if (acao === 'addLin' || acao === 'rmLin' || acao === 'obsLin' || acao === 'relin') {
    const e2 = st.pendEsc.find(x => x.id === k); if (!e2) return;
    const L = linhasDe(e2);
    if (acao === 'addLin') { const u = L[L.length - 1]; L.push({ data: u ? u.data : '', culto: u ? u.culto : '', funcao: '', pessoa: '' }); desenha(); const n = document.getElementById(`l-${k}-${L.length - 1}-${u ? 'funcao' : 'data'}`); if (n) n.focus(); return; }
    if (acao === 'obsLin') { const l = L[+id0]; if (l) { st.notaEsc[k] = juntaNotas(notaDe(e2), [l.funcao, l.pessoa].filter(Boolean).join(': ')); L.splice(+id0, 1); } return desenha(); }
    if (acao === 'rmLin') { L.splice(+id0, 1); return desenha(); }
    if (!confirm('Ler o texto de novo? As mudanças feitas nas linhas vão ser perdidas.')) return;
    st.linhas[k] = lerEscala(e2.texto, e2.mes); delete st.notaEsc[k]; return desenha();
  }
  if (acao === 'pdf' || acao === 'lerPdf') {
    const e2 = st.pendEsc.find(x => x.id === k); if (!e2) return;
    b.disabled = true; st.pdfMsg[k] = acao === 'pdf' ? 'Carregando o PDF…' : 'Lendo o PDF…'; b.textContent = st.pdfMsg[k];
    try {
      const bytes = await bytesDoPdf(k);
      if (!st.pdfUrl[k]) st.pdfUrl[k] = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      st.pdfMsg[k] = '';
      if (acao === 'lerPdf') {
        const L = await linhasDoPdf(bytes, e2.mes);
        if (!L.length) st.pdfMsg[k] = 'Não consegui ler as linhas desse PDF (ele pode ser uma imagem). Abra o PDF e adicione as linhas.';
        else if (!linhasDe(e2).length || confirm(`Encontrei ${L.length} ${L.length === 1 ? 'linha' : 'linhas'} no PDF. Trocar as linhas atuais por elas?`)) { st.notaEsc[k] = juntaNotas(notaDe(e2), ...(L.notas || [])); st.linhas[k] = L; st.pdfMsg[k] = `${L.length} ${L.length === 1 ? 'linha preenchida' : 'linhas preenchidas'} pelo PDF. Confira antes de aprovar.`; }
      }
    } catch { st.pdfMsg[k] = 'Não foi possível abrir o PDF agora. Verifique a internet e tente de novo.'; }
    return desenha();
  }
  if (acao === 'abre') { const c = k + ':' + id; st.abertos.has(c) ? st.abertos.delete(c) : st.abertos.add(c); desenha(); const t = document.getElementById(`mot-${k}-${id}`); if (t) t.focus(); return; }
  const ts = F.serverTimestamp();
  b.disabled = true;
  try {
    if (acao === 'aprova' && k === 'p') {
      const p = st.perfis.find(x => x.id === id);
      await F.updateDoc(F.doc(db, 'perfis', id), { status: 'aprovado', motivo: '', decididoEm: ts });
      st.msgAdm = `Cadastro de ${esc(p ? p.nome : '')} aprovado. ${p ? `<a target="_blank" rel="noopener" href="${esc(wa(p.whats, msgPerfil({ ...p, status: 'aprovado' })))}">Avisar no WhatsApp</a>` : ''}`;
    } else if (acao === 'aprova' && k === 'e') {
      const e2 = st.pendEv.find(x => x.id === id); if (!e2) return;
      const lote = F.writeBatch(db);
      lote.update(F.doc(db, 'solicitacoes', id), { status: 'aprovado', motivo: '', decididoEm: ts });
      lote.set(F.doc(db, 'eventos_app', id), { titulo: e2.titulo, tipo: e2.tipo || '', tipoOutro: e2.tipoOutro || '', culto: e2.culto || '', data: e2.data, hora: e2.hora || '', local: localTxt(e2), dept: e2.dept, obs: e2.obs || '', autor: e2.autor || '', aprovadoEm: ts });
      await lote.commit();
      st.msgAdm = `“${esc(e2.titulo)}” aprovado e incluído em Eventos, Calendário e Programação. ${e2.autorWhats ? `<a target="_blank" rel="noopener" href="${esc(wa(e2.autorWhats, msgEvento({ ...e2, status: 'aprovado' })))}">Avisar no WhatsApp</a>` : ''}`;
    } else if (acao === 'aprova' && k === 's') {
      const e2 = st.pendEsc.find(x => x.id === id); if (!e2) return;
      const dep = String(st.deptEsc[id] ?? e2.dept).trim().slice(0, 150);
      const L = linhasDe(e2).map(l => ({ data: String(l.data || ''), culto: String(l.culto || '').trim().slice(0, 150), funcao: String(l.funcao || '').trim().slice(0, 150), pessoa: String(l.pessoa || '').trim().slice(0, 300) }));
      const ruim = L.findIndex(l => !/^\d{4}-\d{2}-\d{2}$/.test(l.data) || !l.culto || !l.pessoa);
      if (!dep) return mostraErro('lerr-' + id, 'Preencha o departamento.');
      if (!L.length) return mostraErro('lerr-' + id, 'Adicione pelo menos uma linha (data, culto e pessoa) para pôr na aba Escalas.');
      if (ruim >= 0) return mostraErro('lerr-' + id, `A linha ${ruim + 1} está incompleta: precisa de data, culto e pessoa.`);
      if (L.length > 300) return mostraErro('lerr-' + id, 'São linhas demais de uma vez (máximo 300).');
      const lote = F.writeBatch(db);
      L.forEach((l, i) => lote.set(F.doc(db, 'escalas_app', id + '-' + i), { ...l, dept: dep, envio: id, autor: e2.autor || '', aprovadoEm: ts }));
      const nota = notaDe(e2).trim().slice(0, 3000);
      if (nota) lote.set(F.doc(db, 'escalas_app', id + '-nota'), { nota, dept: dep, meses: [...new Set(L.map(l => l.data.slice(0, 7)))], envio: id, aprovadoEm: ts });
      lote.update(F.doc(db, 'escalas_envios', id), { status: 'aprovado', motivo: '', linhas: L.length, deptFinal: dep, decididoEm: ts });
      await lote.commit();
      delete st.linhas[id]; delete st.notaEsc[id];
      st.msgAdm = `${esc(tituloEsc(e2))} aprovada: ${L.length} ${L.length === 1 ? 'linha incluída' : 'linhas incluídas'} na aba Escalas. ${e2.autorWhats ? `<a target="_blank" rel="noopener" href="${esc(wa(e2.autorWhats, msgEscala({ ...e2, status: 'aprovado' })))}">Avisar no WhatsApp</a>` : ''}`;
    } else if (acao === 'recusa') {
      const t = document.getElementById(`mot-${k}-${id}`), motivo = t ? t.value.trim().slice(0, 500) : '';
      const col = { p: 'perfis', e: 'solicitacoes', s: 'escalas_envios' }[k];
      await F.updateDoc(F.doc(db, col, id), { status: 'recusado', motivo, decididoEm: ts });
      st.abertos.delete(k + ':' + id);
      const o = (k === 'p' ? st.perfis : k === 'e' ? st.pendEv : st.pendEsc).find(x => x.id === id);
      const num = o && (k === 'p' ? o.whats : o.autorWhats);
      st.msgAdm = `Marcado como não aprovado. ${num ? `<a target="_blank" rel="noopener" href="${esc(wa(num, ({ p: msgPerfil, e: msgEvento, s: msgEscala })[k]({ ...o, status: 'recusado', motivo })))}">Avisar no WhatsApp</a>` : ''}`;
    } else if (acao === 'volta') {
      await F.updateDoc(F.doc(db, 'perfis', id), { status: 'pendente', decididoEm: ts });
      st.msgAdm = 'Cadastro voltou para análise.';
    } else if (acao === 'tira') {
      if (!confirm('Tirar este evento da agenda do app? A pessoa vai ver que ele não foi aprovado.')) return;
      const lote = F.writeBatch(db);
      lote.delete(F.doc(db, 'eventos_app', id));
      lote.update(F.doc(db, 'solicitacoes', id), { status: 'recusado', motivo: 'Evento retirado da agenda', decididoEm: ts });
      await lote.commit();
      st.msgAdm = 'Evento retirado da agenda.';
    } else if (acao === 'salvaNota') {
      // Observação de uma escala que já foi aprovada (em branco = tira a observação)
      const e2 = st.decEsc.find(x => x.id === id), t = document.getElementById('mot-n-' + id); if (!e2 || !t) return;
      const nota = t.value.trim().slice(0, 3000), ref = F.doc(db, 'escalas_app', id + '-nota'), ant = st.notasApp[id];
      if (nota) await F.setDoc(ref, { nota, dept: e2.deptFinal || e2.dept, meses: ant && ant.meses && ant.meses.length ? ant.meses : [e2.mes], envio: id, aprovadoEm: ts });
      else await F.deleteDoc(ref);
      st.abertos.delete('n:' + id);
      st.msgAdm = nota ? `Observação salva em ${esc(tituloEsc(e2))}.` : 'Observação retirada da escala.';
    } else if (acao === 'tiraEsc') {
      const e2 = st.decEsc.find(x => x.id === id); if (!e2) return;
      if (!confirm('Tirar esta escala da aba Escalas? A pessoa vai ver que ela não foi aprovada.')) return;
      const lote = F.writeBatch(db);
      for (let i = 0; i < (e2.linhas || 0); i++) lote.delete(F.doc(db, 'escalas_app', id + '-' + i));
      lote.delete(F.doc(db, 'escalas_app', id + '-nota'));
      lote.update(F.doc(db, 'escalas_envios', id), { status: 'recusado', motivo: 'Escala retirada da aba Escalas', decididoEm: ts });
      await lote.commit();
      st.msgAdm = 'Escala retirada da aba Escalas.';
    }
    desenha(); scrollTo({ top: 0 });
  } catch { alert('Não foi possível salvar agora. Verifique a internet e tente de novo.'); }
  finally { b.disabled = false; }
});

rota();
iniciar();
