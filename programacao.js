// Programação dos cultos no app (aba Programação):
// - todo mundo toca num dia da semana e vê a programação daquele culto;
// - só a Gisely (conta de administradora no Firebase) vê o botão Editar e consegue gravar;
//   quem garante isso de verdade são as regras do arquivo firestore.rules (programacoes_app);
// - botão que gera o PDF no mesmo modelo que a Gisely usa (tabela Horário | Atividade | Tempo).
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const pd = s => { const [a, b, c] = String(s || '').split('-').map(Number); return new Date(a || 2000, (b || 1) - 1, c || 1); };
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
const hoje = () => ymd(new Date());
const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const CURTO = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dLonga = s => { const d = pd(s); const t = DIAS[d.getDay()]; return t[0].toUpperCase() + t.slice(1) + ', ' + d.getDate() + ' de ' + MES[d.getMonth()]; };
const dBr = s => s.split('-').reverse().join('-');
const CULTO = [0, 3, 6]; // domingo, quarta e sábado
const COL = 'programacoes_app';

const painel = () => window.painel;
const cad = () => window.cadastro || {};
const ehAdmin = () => cad().admin === true;
const toast = m => { const t = $('#toast'), s = $('#tmsg'), b = $('#tbtn'); if (!t) return alert(m); s.textContent = m; b.style.display = 'none'; t.style.display = 'flex'; clearTimeout(toast.t); toast.t = setTimeout(() => { t.style.display = ''; b.style.display = ''; }, 3200); };

// ---------- Modelo ----------
// Cada momento: { hora, min, linhas: [...] }. Cada linha tem um tipo:
//  m = momento (atividade em negrito, detalhe, "Em pé", responsável em vermelho)
//  s = música (vermelho, negrito)
//  x = texto pequeno (ex.: "Entrada dos Diáconos e recolhimento da oferta")
const linhaVazia = t => ({ t, a: '', c: '', r: '', p: false, d: '' });
function deLegado(i) {
  // "Louvor congregacional (1 música)": o número de músicas fica sem destaque, como no modelo
  const m0 = /^(.*?)\s*(\(\d+ músicas?\))$/i.exec(i.atividade || '');
  const L = [{ ...linhaVazia('m'), a: m0 ? m0[1] : i.atividade || '', c: m0 ? m0[2] : '', r: i.resp || '' }];
  const partes = String(i.obs || '').split(' · ').map(x => x.trim()).filter(Boolean);
  const louvor = /louvor/i.test(i.atividade || '');
  for (const p of partes) {
    if (/^em pé$/i.test(p)) { L[0].p = true; continue; }
    const k = p.indexOf(':');
    if (k > 0 && k < 45) { L.push({ ...linhaVazia('m'), a: p.slice(0, k + (/música\)$/i.test(p.slice(0, k)) ? 1 : 0)).trim(), r: p.slice(k + 1).trim() }); continue; }
    if (louvor) { for (const m of p.split(/,\s*/)) if (m) L.push({ ...linhaVazia('s'), a: m }); continue; }
    L.push({ ...linhaVazia('x'), a: p });
  }
  return { hora: i.hora || '', min: i.min ?? '', linhas: L };
}
const normItem = i => Array.isArray(i.linhas) && i.linhas.length ? { hora: i.hora || '', min: i.min ?? '', linhas: i.linhas.map(l => ({ ...linhaVazia(l.t || 'm'), ...l })) } : deLegado(i);
const norm = p => p && { data: p.data, titulo: p.titulo || '', fonte: p.fonte || '', equipe: (p.equipe || []).map(e => ({ funcao: e.funcao || '', pessoa: e.pessoa || '' })), itens: (p.itens || []).map(normItem), app: !!p.app };
const progDe = d => { const p = ((painel() && painel().dados().prog) || []).find(x => x.data === d); return p ? norm(p) : null; };
const todas = () => ((painel() && painel().dados().prog) || []).filter(p => (p.itens || []).length);

// Destaque automático, como no modelo: louvor e mensagem musical em verde; lição em amarelo
const destaque = l => l.d === 'nenhum' ? '' : l.d === 'verde' || l.d === 'amarelo' ? l.d :
  /louvor|mensagem musical/i.test(l.a) ? 'verde' : /estudo da lição|lição online/i.test(l.a) ? 'amarelo' : '';
const minTxt = m => m === '' || m == null ? '' : /^\d+$/.test(String(m)) ? (+m === 1 ? '1 minuto' : m + ' minutos') : String(m);

// Campos antigos (atividade/resp/obs) para o restante do painel (cartão do sábado, texto do WhatsApp)
function legado(it) {
  const [p, ...r] = it.linhas;
  const tx = l => l.t === 'm' ? [l.a, l.c].filter(Boolean).join(' ') + (l.r ? ': ' + l.r : '') : l.a;
  const m = p && p.t === 'm';
  return {
    hora: it.hora, min: it.min,
    atividade: m ? [p.a, p.c].filter(Boolean).join(' ') : (p ? p.a : ''),
    resp: m ? p.r : '',
    obs: [m && p.p ? 'Em pé' : '', ...r.map(tx)].filter(Boolean).join(' · ')
  };
}

// ---------- Visualização (folha igual ao PDF) ----------
function linhaHtml(l) {
  if (l.t === 's') return `<div class="fl fs">${esc(l.a)}</div>`;
  if (l.t === 'x') return `<div class="fl fx">${esc(l.a)}</div>`;
  const h = destaque(l);
  return `<div class="fl"><b${h ? ` class="hl-${h}"` : ''}>${esc(l.a)}</b>${l.c ? ' ' + esc(l.c) : ''}${l.p ? ' <span class="hl-pe">Em pé</span>' : ''}${l.r ? ' – <em>' + esc(l.r) + '</em>' : ''}</div>`;
}
const titulo = d => `IASD BOTAFOGO – ${DIAS[pd(d).getDay()].toUpperCase()} – ${dBr(d)}`;
function folha(p) {
  return `<div class="folha"><p class="ftit">${esc(titulo(p.data))}</p>
  ${p.equipe.length ? `<div class="feq">${p.equipe.map(e => `<div><b>${esc(e.funcao)}:</b> <em>${esc(e.pessoa)}</em></div>`).join('')}</div>` : ''}
  <table class="ftab"><thead><tr><th>Horário</th><th>Atividade</th><th>Tempo</th></tr></thead>
  <tbody>${p.itens.map(i => `<tr><td>${esc(i.hora)}</td><td>${i.linhas.map(linhaHtml).join('')}</td><td>${esc(minTxt(i.min))}</td></tr>`).join('')}</tbody></table></div>`;
}

// ---------- Bloco na aba Programação ----------
const vs = { ini: hoje(), sel: null };
const blk = document.createElement('section');
blk.id = 'pgv';
blk.setAttribute('aria-labelledby', 'pgvt');

function diaPadrao() {
  const d0 = vs.ini;
  for (let i = 0; i < 7; i++) { const d = addD(d0, i); if (progDe(d)) return d; }
  for (let i = 0; i < 7; i++) { const d = addD(d0, i); if (pd(d).getDay() === 6) return d; }
  return d0;
}
const acoes = (d, adm) => { const sh = !!(navigator.canShare && window.File);
  return `<div class="pgact">${sh ? `<button type="button" class="pri" data-pgpdf="share" data-pgd="${d}">Compartilhar PDF</button>` : ''}<button type="button"${sh ? '' : ' class="pri"'} data-pgpdf="baixar" data-pgd="${d}">Baixar PDF</button>${adm ? `<button type="button" data-pgedit data-pgd="${d}">Editar programação</button>` : ''}</div>`; };

// Aba "Hoje": o dia atual, qualquer que seja (programação, eventos e escala de hoje)
const hojeBlk = document.createElement('section');
hojeBlk.id = 'pghoje';
function desenharHoje() {
  const d = hoje(), p = progDe(d), adm = ehAdmin(), D = (painel() && painel().dados()) || {};
  const evs = (D.ev || []).filter(e => e.data <= d && (e.dataFim && e.dataFim > e.data ? e.dataFim : e.data) >= d).sort((a, b) => String(a.hora).localeCompare(String(b.hora)));
  const esc = (D.esc || []).filter(x => x.data === d);
  const cultos = [...new Set(esc.map(x => x.culto || 'Escala'))];
  let prox = null;
  for (let i = 1; i <= 14 && !prox; i++) { const x = addD(d, i); if (progDe(x) || CULTO.includes(pd(x).getDay())) prox = x; }
  hojeBlk.innerHTML = `<div class="pgcab"><p class="pghj">Hoje</p><h2>${esc_(dLonga(d))}</h2>${p && p.titulo ? `<p>${esc_(p.titulo)}</p>` : ''}</div>
  ${p ? acoes(d, adm) + folha(p) : `<p class="empty">${CULTO.includes(pd(d).getDay()) ? 'A programação do culto de hoje ainda não foi lançada.' : 'Hoje não tem culto.'}</p>${adm && CULTO.includes(pd(d).getDay()) ? `<div class="pgact"><button type="button" class="pri" data-pgedit data-pgd="${d}">Criar programação</button></div>` : ''}`}
  ${evs.length ? `<h3 class="pgsec">Eventos de hoje</h3><ul class="pglist">${evs.map(e => `<li><span>${esc_(e.hora || '')}</span><span><b>${esc_(e.titulo)}</b>${e.local ? ' · ' + esc_(e.local) : ''}</span></li>`).join('')}</ul>` : ''}
  ${esc.length ? `<h3 class="pgsec">Escala de hoje</h3>${cultos.map(c => `<h4 class="pgsub">${esc_(c)}</h4><ul class="pglist">${esc.filter(x => (x.culto || 'Escala') === c).map(x => `<li><span>${esc_(x.dept || '')}${x.funcao ? ' · ' + esc_(x.funcao) : ''}</span><b>${esc_(x.pessoa)}</b></li>`).join('')}</ul>`).join('')}` : ''}
  ${!p && !evs.length && prox ? `<div class="pgact" style="margin-top:14px"><button type="button" data-pgdia="${prox}">Ver o próximo culto: ${esc_(dLonga(prox).toLowerCase())} ›</button></div>` : ''}`;
}
const esc_ = esc;

function desenhar() {
  if (!vs.sel) vs.sel = diaPadrao();
  const dias = Array.from({ length: 7 }, (_, i) => addD(vs.ini, i));
  const p = progDe(vs.sel), adm = ehAdmin();
  blk.innerHTML = `<h2 id="pgvt" class="vh">Programação dos cultos</h2>
  <p class="pgvsub">Toque no dia para ver a programação.${adm ? ' <b>Você pode editar.</b>' : ''}</p>
  <div class="pgsem"><button type="button" class="pgnav" data-pgsem="-7" aria-label="Semana anterior">‹</button>
  <div class="pgdias" role="group" aria-label="Dias da semana">${dias.map(d => { const g = pd(d), tem = !!progDe(d); return `<button type="button" class="pgd${CULTO.includes(g.getDay()) ? ' cu' : ''}${d === hoje() ? ' hj' : ''}" data-pgdia="${d}" aria-pressed="${d === vs.sel}" aria-label="${esc(dLonga(d))}${tem ? ', tem programação' : ''}"><small>${CURTO[g.getDay()]}</small><b>${g.getDate()}</b><i${tem ? '' : ' hidden'}></i></button>`; }).join('')}</div>
  <button type="button" class="pgnav" data-pgsem="7" aria-label="Próxima semana">›</button></div>
  <div class="pgcab"><h3>${esc(dLonga(vs.sel))}</h3>${p && p.titulo ? `<p>${esc(p.titulo)}</p>` : ''}</div>
  ${p ? acoes(vs.sel, adm) + folha(p)
    : `<p class="empty">Ainda não há programação para este dia.</p>${adm ? '<div class="pgact"><button type="button" class="pri" data-pgedit>Criar programação</button></div>' : ''}`}`;
}

// Liga o bloco na aba (o painel redesenha a aba inteira a cada atualização)
const vsem = document.getElementById('v-semana');
function encaixa() {
  if (!vsem) return;
  if (vsem.firstChild !== hojeBlk || hojeBlk.nextSibling !== blk) { vsem.prepend(blk); vsem.prepend(hojeBlk); }
  desenhar(); desenharHoje();
  // Linhas "Os próximos 7 dias": tocar no dia abre a programação dele
  vsem.querySelectorAll(':scope > .cols .day').forEach((el, i) => {
    const d = addD(hoje(), i);
    el.dataset.pgdia = d;
    if (progDe(d) && !el.querySelector('.pgver')) {
      const c = el.children[1];
      if (c) { c.querySelector('.empty')?.remove(); c.insertAdjacentHTML('afterbegin', `<button type="button" class="pgver" data-pgdia="${d}">Programação do culto ›</button>`); }
    }
  });
}
if (vsem) { new MutationObserver(encaixa).observe(vsem, { childList: true }); encaixa(); }

// ---------- Abas da Programação: Hoje | Programação dos cultos | Próximos 7 dias ----------
const ABAS = [['hoje', 'Hoje'], ['cultos', 'Programação dos cultos'], ['dias', 'Próximos 7 dias']];
const barra = document.createElement('div');
barra.id = 'pgabas';
barra.setAttribute('role', 'tablist');
barra.setAttribute('aria-label', 'Programação');
barra.innerHTML = ABAS.map(([k, t]) => `<button type="button" role="tab" data-pgaba="${k}">${t}</button>`).join('');
document.querySelector('header')?.before(barra);
function aba(k) {
  for (const [a] of ABAS) document.body.classList.toggle('pga-' + a, a === k);
  barra.querySelectorAll('[data-pgaba]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.pgaba === k)));
}
// "Hoje" vira "Sábado" nos outros dias da semana, porque ali aparece o próximo sábado
barra.addEventListener('click', e => { const b = e.target.closest('[data-pgaba]'); if (b) { aba(b.dataset.pgaba); scrollTo({ top: 0 }); } });
barra.addEventListener('keydown', e => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const bs = [...barra.querySelectorAll('[data-pgaba]')], i = bs.indexOf(document.activeElement);
  if (i < 0) return;
  const n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length]; n.focus(); aba(n.dataset.pgaba);
});
addEventListener('hashchange', () => { if (location.hash === '#semana') aba('hoje'); });
aba('hoje');

document.addEventListener('click', e => {
  const b = e.target.closest('[data-pgdia],[data-pgsem],[data-pgpdf],[data-pgedit]');
  if (!b || !blk.isConnected) return;
  if (b.dataset.pgsem) { vs.ini = addD(vs.ini, +b.dataset.pgsem); vs.sel = null; desenhar(); return; }
  if (b.dataset.pgdia) {
    if (e.target.closest('a,input,[data-ed],[data-del]')) return;
    const d = b.dataset.pgdia;
    if (d < vs.ini || d > addD(vs.ini, 6)) vs.ini = d;
    vs.sel = d; desenhar();
    if (!blk.contains(b)) { aba('cultos'); scrollTo({ top: 0 }); }
    else blk.querySelector(`[data-pgdia="${d}"]`)?.focus();
    return;
  }
  if (b.dataset.pgpdf) return pdf(b.dataset.pgd || vs.sel, b.dataset.pgpdf, b);
  if (b.hasAttribute('data-pgedit')) return editar(b.dataset.pgd || vs.sel);
});

// ---------- Firebase: programações do app ----------
let ouvindo = false;
function liga() {
  const c = cad();
  if (!c.db || ouvindo) return;
  ouvindo = true;
  const F = c.F;
  F.onSnapshot(F.query(F.collection(c.db, COL), F.where('data', '>=', addD(hoje(), -180))), s => {
    painel() && painel().progExtra(s.docs.map(x => ({ ...x.data(), data: x.id, app: true })));
  }, () => {});
}
addEventListener('cadastro:pronto', liga);
addEventListener('cadastro:admin', () => { if (blk.isConnected) { desenhar(); desenharHoje(); } });
liga();

// ---------- Edição (só administradora) ----------
let ed = null;
const dlg = document.createElement('dialog');
dlg.id = 'pgdlg';
dlg.innerHTML = '<form method="dialog" id="pgfrm"></form>';
document.body.append(dlg);
const frm = dlg.querySelector('form');

function editar(d) {
  if (!ehAdmin()) return toast('Só a Gisely pode editar a programação.');
  const p = progDe(d);
  ed = p ? JSON.parse(JSON.stringify(p)) : { data: d, titulo: '', fonte: '', equipe: [], itens: [], app: false };
  ed.existeNoApp = !!(p && p.app);
  desenhaEd();
  dlg.showModal();
}

const OPC_D = [['', 'Cor automática'], ['verde', 'Fundo verde'], ['amarelo', 'Fundo amarelo'], ['nenhum', 'Sem cor']];
function linhaEd(l, i, j) {
  const tipo = `<select data-k="t" aria-label="Tipo de linha"><option value="m"${l.t === 'm' ? ' selected' : ''}>Momento</option><option value="s"${l.t === 's' ? ' selected' : ''}>Música</option><option value="x"${l.t === 'x' ? ' selected' : ''}>Texto pequeno</option></select>`;
  const x = `<button type="button" class="pgx" data-pgxl="${i}:${j}" aria-label="Apagar linha">✕</button>`;
  if (l.t !== 'm') return `<div class="pgl pgl-${l.t}" data-j="${j}">${tipo}<input data-k="a" value="${esc(l.a)}" placeholder="${l.t === 's' ? 'Nome da música' : 'Texto'}" aria-label="${l.t === 's' ? 'Nome da música' : 'Texto'}">${x}</div>`;
  return `<div class="pgl pgl-m" data-j="${j}">${tipo}
   <input data-k="a" value="${esc(l.a)}" placeholder="Momento (ex.: Oração)" aria-label="Momento">
   <input data-k="c" value="${esc(l.c)}" placeholder="Detalhe (ex.: (1 música))" aria-label="Detalhe">
   <input data-k="r" value="${esc(l.r)}" placeholder="Responsável" aria-label="Responsável">
   <label class="pgck"><input type="checkbox" data-k="p"${l.p ? ' checked' : ''}> Em pé</label>
   <select data-k="d" aria-label="Destaque">${OPC_D.map(([v, t]) => `<option value="${v}"${(l.d || '') === v ? ' selected' : ''}>${t}</option>`).join('')}</select>${x}</div>`;
}
function desenhaEd(foco) {
  const outras = todas().filter(p => p.data !== ed.data).sort((a, b) => b.data.localeCompare(a.data)).slice(0, 12);
  const mesmoDia = outras.find(p => pd(p.data).getDay() === pd(ed.data).getDay());
  frm.innerHTML = `<div class="pgedh"><h3>Programação · ${esc(dLonga(ed.data))}</h3><button type="button" class="pgx" data-pgclose aria-label="Fechar">✕</button></div>
  ${!ed.itens.length && outras.length ? `<p class="pgcopy">Começar a partir de: <select id="pgbase">${outras.map(p => `<option value="${p.data}"${mesmoDia && p.data === mesmoDia.data ? ' selected' : ''}>${esc(dLonga(p.data))}</option>`).join('')}</select><button type="button" data-pgbase>Usar como base</button></p>` : ''}
  <label class="f">Título do culto (aparece no app, não no PDF)<input id="pg_tit" value="${esc(ed.titulo)}" placeholder="Ex.: Encerramento do Mutirão de Natal"></label>
  <fieldset class="pgs"><legend>Equipe do dia (cabeçalho do PDF)</legend>
  ${ed.equipe.map((e, i) => `<div class="pe" data-i="${i}"><input data-k="funcao" value="${esc(e.funcao)}" placeholder="Função (ex.: Pianista)" aria-label="Função"><input data-k="pessoa" value="${esc(e.pessoa)}" placeholder="Pessoa" aria-label="Pessoa"><button type="button" class="pgx" data-pgxe="${i}" aria-label="Remover da equipe">✕</button></div>`).join('')}
  <button type="button" data-pgae>+ Pessoa na equipe</button></fieldset>
  <fieldset class="pgs"><legend>Momentos do culto, na ordem</legend>
  ${ed.itens.map((it, i) => `<div class="pgi" data-i="${i}">
    <div class="pgit"><label>Horário<input data-k="hora" value="${esc(it.hora)}" placeholder="9:30" inputmode="numeric"></label><label>Tempo (min)<input data-k="min" value="${esc(it.min ?? '')}" placeholder="5" inputmode="numeric"></label>
    <span class="pb"><button type="button" data-pgm="${i}:-1" aria-label="Subir" ${i ? '' : 'disabled'}>↑</button><button type="button" data-pgm="${i}:1" aria-label="Descer" ${i < ed.itens.length - 1 ? '' : 'disabled'}>↓</button><button type="button" class="pgx" data-pgxi="${i}" aria-label="Apagar momento">✕</button></span></div>
    ${it.linhas.map((l, j) => linhaEd(l, i, j)).join('')}
    <div class="pgadd"><button type="button" data-pgal="${i}:m">+ Outro momento</button><button type="button" data-pgal="${i}:s">+ Música</button><button type="button" data-pgal="${i}:x">+ Texto</button></div></div>`).join('')}
  <div class="pgadd"><button type="button" data-pgai>+ Novo horário</button>${ed.itens.length > 1 ? '<button type="button" data-pgrecalc>Recalcular horários pelos minutos</button>' : ''}</div></fieldset>
  <div class="ft">${ed.existeNoApp ? '<button type="button" data-pgdel style="margin-right:auto">Apagar</button>' : ''}<button type="button" data-pgclose>Cancelar</button><button class="pri">Salvar</button></div>`;
  if (foco) frm.querySelector(foco)?.focus();
}
function sincroniza() {
  ed.titulo = $('#pg_tit').value.trim();
  ed.equipe = [...frm.querySelectorAll('.pe')].map(r => ({ funcao: r.querySelector('[data-k=funcao]').value.trim(), pessoa: r.querySelector('[data-k=pessoa]').value.trim() }));
  frm.querySelectorAll('.pgi').forEach(r => {
    const it = ed.itens[+r.dataset.i];
    it.hora = r.querySelector('[data-k=hora]').value.trim();
    const m = r.querySelector('[data-k=min]').value.trim(); it.min = /^\d+$/.test(m) ? +m : m;
    r.querySelectorAll('.pgl').forEach(lr => {
      const l = it.linhas[+lr.dataset.j];
      lr.querySelectorAll('[data-k]').forEach(c => { l[c.dataset.k] = c.type === 'checkbox' ? c.checked : c.value.trim(); });
    });
  });
}
const paraMin = h => { const m = /^(\d{1,2})[:h](\d{2})$/.exec(String(h).trim()); return m ? +m[1] * 60 + +m[2] : null; };
frm.addEventListener('change', e => { if (e.target.matches('.pgl select[data-k=t]')) { sincroniza(); desenhaEd(); } });
frm.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if (!b || b.type === 'submit' || !b.closest('form')) return;
  const ds = b.dataset;
  if ('pgclose' in ds) return dlg.close();
  sincroniza();
  let foco = null;
  if ('pgae' in ds) { ed.equipe.push({ funcao: '', pessoa: '' }); foco = '.pe:last-of-type [data-k=funcao]'; }
  if (ds.pgxe) ed.equipe.splice(+ds.pgxe, 1);
  if ('pgai' in ds) {
    const u = ed.itens[ed.itens.length - 1], t = u && paraMin(u.hora);
    const hora = t != null && /^\d+$/.test(String(u.min)) ? Math.floor((t + +u.min) / 60) + ':' + pad((t + +u.min) % 60) : '';
    ed.itens.push({ hora, min: '', linhas: [linhaVazia('m')] }); foco = `.pgi[data-i="${ed.itens.length - 1}"] [data-k=a]`;
  }
  if (ds.pgxi) { if (!confirm('Apagar este horário da programação?')) return; ed.itens.splice(+ds.pgxi, 1); }
  if (ds.pgm) { const [i, n] = ds.pgm.split(':').map(Number), j = i + n; if (j >= 0 && j < ed.itens.length) [ed.itens[i], ed.itens[j]] = [ed.itens[j], ed.itens[i]]; }
  if (ds.pgal) { const [i, t] = ds.pgal.split(':'); ed.itens[+i].linhas.push(linhaVazia(t)); foco = `.pgi[data-i="${i}"] .pgl:last-of-type [data-k=a]`; }
  if (ds.pgxl) { const [i, j] = ds.pgxl.split(':').map(Number); ed.itens[i].linhas.splice(j, 1); if (!ed.itens[i].linhas.length) ed.itens[i].linhas.push(linhaVazia('m')); }
  if ('pgrecalc' in ds) {
    let t = paraMin(ed.itens[0].hora);
    if (t == null) { toast('Preencha o horário do primeiro momento (ex.: 9:30).'); return; }
    for (const it of ed.itens) { it.hora = Math.floor(t / 60) + ':' + pad(t % 60); t += /^\d+$/.test(String(it.min)) ? +it.min : 0; }
    toast('Horários recalculados. Confira antes de salvar.');
  }
  if ('pgbase' in ds) {
    const o = progDe($('#pgbase').value);
    if (o) { ed.itens = o.itens; if (!ed.equipe.length) ed.equipe = o.equipe; toast('Copiado de ' + dLonga(o.data).toLowerCase() + '. Troque nomes e músicas.'); }
  }
  if ('pgdel' in ds) {
    if (!confirm('Apagar a programação de ' + dLonga(ed.data).toLowerCase() + '?')) return;
    const c = cad();
    try { await c.F.deleteDoc(c.F.doc(c.db, COL, ed.data)); dlg.close(); toast('Programação apagada.'); }
    catch { toast('Não foi possível apagar. Confira se você entrou na sua conta.'); }
    return;
  }
  desenhaEd(foco);
});
frm.addEventListener('submit', async e => {
  e.preventDefault();
  sincroniza();
  const c = cad();
  if (!ehAdmin() || !c.db) return toast('Só a Gisely pode editar a programação.');
  const itens = ed.itens.map(it => ({ ...it, linhas: it.linhas.filter(l => l.a || l.r || l.c) })).filter(it => it.linhas.length || it.hora);
  const corpo = {
    data: ed.data, titulo: ed.titulo, fonte: ed.fonte || '',
    equipe: ed.equipe.filter(x => x.funcao || x.pessoa),
    itens: itens.map(it => ({ ...legado({ ...it, linhas: it.linhas.length ? it.linhas : [linhaVazia('m')] }), linhas: it.linhas })),
    atualizadoEm: new Date().toISOString()
  };
  const bt = frm.querySelector('.pri'); bt.disabled = true; bt.textContent = 'Salvando…';
  try { await c.F.setDoc(c.F.doc(c.db, COL, ed.data), corpo); dlg.close(); vs.sel = ed.data; toast('Programação salva. Já aparece para todos.'); }
  catch { bt.disabled = false; bt.textContent = 'Salvar'; toast('Não foi possível salvar. Confira a internet e se você entrou na sua conta.'); }
});

// ---------- PDF no modelo da Gisely ----------
let jsPDFp = null;
const carregaPDF = () => jsPDFp || (jsPDFp = new Promise((ok, no) => {
  if (window.jspdf) return ok(window.jspdf.jsPDF);
  const s = document.createElement('script'); s.src = 'vendor/jspdf.umd.min.js';
  s.onload = () => ok(window.jspdf.jsPDF); s.onerror = () => { jsPDFp = null; no(new Error('pdf')); };
  document.head.append(s);
}));

const PT = 0.3528; // 1 pt em mm
const COR = { preto: [0, 0, 0], nome: [255, 0, 0], musica: [192, 0, 0], verde: [0, 255, 0], amarelo: [255, 255, 0], pe: [132, 166, 184], cab: [196, 215, 155] };
// Segmentos com estilo de cada linha da coluna Atividade
function segmentos(l) {
  if (l.t === 's') return [{ t: l.a, f: 'bold', s: 10, c: COR.musica }];
  if (l.t === 'x') return [{ t: l.a, f: 'normal', s: 9, c: COR.preto }];
  const h = destaque(l), S = [];
  if (l.a) S.push({ t: l.a, f: 'bold', s: 10, c: COR.preto, bg: h ? COR[h] : null });
  if (l.c) S.push({ t: ' ' + l.c, f: 'normal', s: 10, c: COR.preto });
  if (l.p) S.push({ t: ' ' }, { t: 'Em pé', f: 'normal', s: 10, c: COR.preto, bg: COR.pe });
  if (l.r) S.push({ t: ' – ', f: 'normal', s: 10, c: COR.preto }, { t: l.r, f: 'bolditalic', s: 12, c: COR.nome });
  return S;
}
// Quebra os segmentos em linhas que cabem na largura, palavra por palavra
function quebra(doc, segs, larg) {
  const toks = [];
  for (const g of segs) for (const p of String(g.t).split(/(\s+)/)) if (p) toks.push({ ...g, f: g.f || 'normal', s: g.s || 10, c: g.c || COR.preto, t: p });
  const med = k => { doc.setFont('helvetica', k.f); doc.setFontSize(k.s); return doc.getTextWidth(k.t); };
  const linhas = []; let at = [], w = 0;
  for (const k of toks) {
    k.w = med(k);
    const esp = /^\s+$/.test(k.t);
    if (!esp && at.length && w + k.w > larg) { while (at.length && /^\s+$/.test(at[at.length - 1].t)) w -= at.pop().w; linhas.push({ toks: at, w }); at = []; w = 0; }
    if (esp && !at.length) continue;
    at.push(k); w += k.w;
  }
  while (at.length && /^\s+$/.test(at[at.length - 1].t)) w -= at.pop().w;
  if (at.length) linhas.push({ toks: at, w });
  for (const l of linhas) { l.s = Math.max(...l.toks.map(k => k.s)); l.h = l.s * PT * 1.18; }
  return linhas;
}
async function gerarPDF(p) {
  const jsPDF = await carregaPDF();
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const X = [10.7, 30.2, 167.5, 201.2], BASE = 287;
  const fonte = (f, s, c) => { doc.setFont('helvetica', f); doc.setFontSize(s); doc.setTextColor(...(c || COR.preto)); };
  // Título
  fonte('bold', 12.5); doc.text(titulo(p.data), 105, 14, { align: 'center' });
  // Equipe em duas colunas, rótulo preto e nome em vermelho
  let y = 22;
  p.equipe.forEach((e, i) => {
    const x = i % 2 ? 119 : 17.5, yy = y + Math.floor(i / 2) * 4.7;
    fonte('bold', 10); const rot = e.funcao + ': '; doc.text(rot, x, yy);
    const w = doc.getTextWidth(rot); fonte('bolditalic', 10, COR.nome); doc.text(e.pessoa, x + w, yy);
  });
  y = p.equipe.length ? y + Math.ceil(p.equipe.length / 2) * 4.7 + 1.5 : 22;
  doc.setDrawColor(0);
  const cabecalho = () => {
    doc.setFillColor(...COR.cab); doc.rect(X[0], y, X[3] - X[0], 5.8, 'F');
    doc.setLineWidth(0.45); doc.rect(X[0], y, X[3] - X[0], 5.8);
    doc.setLineWidth(0.3); doc.line(X[1], y, X[1], y + 5.8); doc.line(X[2], y, X[2], y + 5.8);
    fonte('bold', 10);
    doc.text('Horário', (X[0] + X[1]) / 2, y + 4.1, { align: 'center' });
    doc.text('Atividade', (X[1] + X[2]) / 2, y + 4.1, { align: 'center' });
    doc.text('Tempo', (X[2] + X[3]) / 2, y + 4.1, { align: 'center' });
    y += 5.8;
  };
  cabecalho();
  const larg = X[2] - X[1] - 4;
  for (const it of p.itens) {
    const blocos = it.linhas.map(l => quebra(doc, segmentos(l), larg)).flat();
    const conteudo = blocos.reduce((a, l) => a + l.h, 0);
    const h = Math.max(6.6, conteudo + 2.2);
    if (y + h > BASE) { doc.addPage(); y = 12; cabecalho(); }
    // Atividade: linhas centralizadas, com destaque atrás das palavras
    let yy = y + (h - conteudo) / 2;
    for (const l of blocos) {
      const base = yy + l.h * 0.8;
      let x = (X[1] + X[2]) / 2 - l.w / 2;
      for (const k of l.toks) {
        if (k.bg) { doc.setFillColor(...k.bg); doc.rect(x, base - k.s * PT * 0.78, k.w + 0.05, k.s * PT * 1.02, 'F'); }
        x += k.w;
      }
      x = (X[1] + X[2]) / 2 - l.w / 2;
      for (const k of l.toks) { if (!/^\s+$/.test(k.t)) { fonte(k.f, k.s, k.c); doc.text(k.t, x, base); } x += k.w; }
      yy += l.h;
    }
    fonte('normal', 10);
    doc.text(String(it.hora || ''), (X[0] + X[1]) / 2, y + h / 2 + 1.3, { align: 'center' });
    doc.text(minTxt(it.min), (X[2] + X[3]) / 2, y + h / 2 + 1.3, { align: 'center' });
    doc.setLineWidth(0.3);
    doc.line(X[1], y, X[1], y + h); doc.line(X[2], y, X[2], y + h);
    doc.setLineWidth(0.45);
    doc.line(X[0], y, X[0], y + h); doc.line(X[3], y, X[3], y + h); doc.line(X[0], y + h, X[3], y + h);
    y += h;
  }
  return doc.output('blob');
}
const nomeArq = d => `Programação IASD Botafogo ${DIAS[pd(d).getDay()]} ${dBr(d)}.pdf`;
async function pdf(d, modo, bt) {
  const p = progDe(d);
  if (!p) return;
  const old = bt.textContent; bt.disabled = true; bt.textContent = 'Gerando PDF…';
  try {
    const blob = await gerarPDF(p), nome = nomeArq(d);
    const file = new File([blob], nome, { type: 'application/pdf' });
    if (modo === 'share' && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Programação · ' + dLonga(d) }); }
      catch (er) { if (er && er.name !== 'AbortError') baixar(blob, nome); }
    } else baixar(blob, nome);
  } catch { toast('Não foi possível gerar o PDF. Abra o app com internet e tente de novo.'); }
  finally { bt.disabled = false; bt.textContent = old; }
}
function baixar(blob, nome) {
  const u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}

// Para testes e para o resto do app
window.programacao = { gerarPDF: d => { const p = progDe(d); return p ? gerarPDF(p) : null; }, progDe };
}
