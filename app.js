// Camada "aplicativo" do app Adventistas Botafogo: tela de Início (canais oficiais para todos,
// área da liderança para cadastros aprovados, Controle só para a Gisely), Agenda oficial,
// menu de baixo com ícones e folha "Mais". Roda depois do script do painel.
{
const $ = s => document.querySelector(s);
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  inicio: svg('<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>'),
  prog: svg('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 10h6M9 14h6M9 18h4"/>'),
  agenda: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/>'),
  escalas: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.3c3 .1 5.5 2.5 5.5 5.7"/>'),
  eventos: svg('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
  redes: svg('<path d="M3 10v4h3l7 5V5L6 10z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a7.5 7.5 0 0 1 0 11"/>'),
  mundo: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z"/>'),
  dept: svg('<path d="M12 3 3 8l9 5 9-5z"/><path d="M3 12.5l9 5 9-5"/><path d="M3 17l9 5 9-5"/>'),
  atencao: svg('<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/>'),
  recados: svg('<path d="M5 4h14v11l-5 5H5z"/><path d="M14 20v-5h5"/><path d="M8.5 9h7M8.5 12.5h4"/>'),
  perfil: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>'),
  novoev: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M12 13v6M9 16h6"/>'),
  envesc: svg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7"/><path d="M14 3l5 5v4"/><path d="M8 9h5M8 13h4"/><path d="M15 19h6M18 16l3 3-3 3"/>'),
  contatos: svg('<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7.5 17.5c.8-2 2.5-3 4.5-3s3.7 1 4.5 3"/>'),
  aprov: svg('<path d="M9 12l2 2 4-4"/><path d="M12 3l2.4 1.8 3-.2.9 2.9 2.5 1.7-1 2.8 1 2.8-2.5 1.7-.9 2.9-3-.2L12 21l-2.4-1.8-3 .2-.9-2.9L3.2 14.8l1-2.8-1-2.8 2.5-1.7.9-2.9 3 .2z"/>'),
  agof: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="m12 12.3 1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z"/>'),
  insta: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".9" fill="currentColor"/>'),
  yt: svg('<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/>'),
  whats: svg('<path d="M4 20l1.3-3.9A8.5 8.5 0 1 1 8.2 19z"/><path d="M9 8.6c.2-.5.6-.6.9-.6l.6.1.9 2c.1.2 0 .5-.2.7l-.5.6c.6 1.2 1.6 2.2 2.8 2.8l.6-.5c.2-.2.5-.3.7-.2l2 .9.1.6c0 .3-.1.7-.6.9-.6.4-1.4.6-2.4.3A9 9 0 0 1 9.3 11c-.4-1-.6-1.8-.3-2.4z" fill="currentColor" stroke="none"/>'),
  grupo: svg('<path d="M3 10v4h3l7 5V5L6 10z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a7.5 7.5 0 0 1 0 11"/>'),
  pdf: svg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="M12 12v6M9.5 15.5 12 18l2.5-2.5"/>'),
  compartilhar: svg('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>'),
  trad: svg('<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="7" rx="1.6"/><rect x="16.5" y="14" width="4.5" height="7" rx="1.6"/>'),
  mais: svg('<circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/>')
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const longa = d => DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()];

// Quem está usando: "membro" (padrão), "lider" (cadastro aprovado) ou "admin" (a Gisely).
// cadastro.js confirma pelo Firebase; aqui começa com o último nível visto neste aparelho para não piscar.
// Esconder na tela é só aparência: os dados da liderança só chegam do Firebase para quem tem permissão.
try { const n = localStorage.getItem('nivel'); if (['lider', 'admin'].includes(n)) document.documentElement.dataset.nivel = n; } catch {}
const nivel = () => document.documentElement.dataset.nivel || 'membro';

// Canais oficiais da igreja (aparecem para todo mundo)
const WA_IGREJA = '5521972123345';
const CANAIS = [
  { cls: 'ig', ic: IC.insta, t: 'Instagram', s: '@adventistasbotafogo', href: 'https://www.instagram.com/adventistasbotafogo/' },
  { cls: 'yt', ic: IC.yt, t: 'YouTube', s: 'cultos e transmissões', href: 'https://www.youtube.com/@AdventistasBotafogo' },
  { cls: 'wa', ic: IC.grupo, t: 'Informativos', s: 'grupo oficial no WhatsApp', href: 'https://chat.whatsapp.com/HE3UNU4Rd3a8SfRhSiBjEj' },
  { cls: 'wa', ic: IC.whats, t: 'Fale com a igreja', s: 'WhatsApp (21) 97212-3345', href: 'https://wa.me/' + WA_IGREJA + '?text=' + encodeURIComponent('Olá! Vim pelo app da igreja.') },
  { cls: 'site largo', ic: IC.mundo, t: 'Site oficial', s: 'adventistasbotafogo.org.br', href: 'https://adventistasbotafogo.org.br/' }
];
// Instagram dos departamentos: aparecem menores, logo abaixo dos canais oficiais (o @adventistasbotafogo segue em destaque).
// Para incluir outro, é só acrescentar uma linha aqui.
// Tradução simultânea dos cultos de sábado (o mesmo link do card da Agenda oficial, em agenda-oficial/boletim.json).
const TRADUCAO = 'https://adventvoice7.com/en/view/0c4fb4f6?lang=EN-US';
const INSTA_DEPS = [
  { t: 'Jovens', u: 'jovensbotafogo' },
  { t: 'Desbravadores', u: 'desbravadoresbotafogo' },
  { t: 'Aventureiros', u: 'estrelinhasdebotafogo' }
];

// Tela de Início
const hoje = new Date();
const inicio = document.createElement('div');
inicio.id = 'inicio';
inicio.innerHTML = `
<div class="topo">
  <div class="marca"><img src="icones/icone-192.png" alt=""><div><b>Adventistas Botafogo</b><span class="dep so-lider">Departamento de Programação e Comunicação</span><span class="dep so-membro">Igreja Adventista do Sétimo Dia</span><span>${esc(longa(hoje))}</span></div></div>
  <p class="resp so-lider">Responsável: Gisely Chagas · Contato (22) 99834-2568</p>
  <a class="prox so-lider" href="#semana" id="prox"><small>Próximo sábado</small><strong>Carregando…</strong></a>
</div>
<section class="oficial" aria-labelledby="oft">
  <h2 id="oft" class="so-lider">Canais oficiais</h2>
  <a class="agof" href="#agenda-oficial"><span class="ic">${IC.agof}</span><span><b>Agenda oficial</b><small>eventos e avisos divulgados nos cultos</small></span><span class="seta" aria-hidden="true">›</span></a>
  <a class="trad" href="${esc(TRADUCAO)}" target="_blank" rel="noopener"><span class="ic">${IC.trad}</span><span><b>Tradução simultânea</b><small lang="en">Translation · Listen in your language</small><small lang="es">Traducción · Escucha en tu idioma</small></span><span class="seta" aria-hidden="true">›</span></a>
  <div class="canais">
    ${CANAIS.map(c => `<a class="${c.cls}" href="${esc(c.href)}" target="_blank" rel="noopener"><span class="ic">${c.ic}</span><span><b>${esc(c.t)}</b><small>${esc(c.s)}</small></span></a>`).join('')}
  </div>
  <div class="igdeps" aria-labelledby="igdt">
    <h3 id="igdt">Instagram dos departamentos</h3>
    <div>${INSTA_DEPS.map(d => `<a href="https://www.instagram.com/${esc(d.u)}/" target="_blank" rel="noopener"><span class="ic">${IC.insta}</span><span><b>${esc(d.t)}</b><small>@${esc(d.u)}</small></span></a>`).join('')}</div>
  </div>
  <a class="souLider deps so-membro" href="#ajustes"><span class="ic">${IC.dept}</span><span><b>Departamentos e líderes</b><small>conheça quem lidera cada departamento e ministério</small></span><span class="seta" aria-hidden="true">›</span></a>
  <a class="souLider so-membro" href="#perfil"><span class="ic">${IC.perfil}</span><span><b>É líder ou responsável de departamento?</b><small>Entre ou cadastre seu perfil para ver a área da liderança</small></span><span class="seta" aria-hidden="true">›</span></a>
</section>
<nav class="grade so-lider" aria-label="Atalhos da liderança">
  <h2 class="glid">Liderança</h2>
  <a href="#semana"><span class="ic">${IC.prog}</span>Programação</a>
  <a href="#escalas"><span class="ic">${IC.escalas}</span>Escalas</a>
  <a href="#eventos"><span class="ic">${IC.eventos}</span>Eventos</a>
  <a href="#calendario"><span class="ic">${IC.agenda}</span>Agenda</a>
  <a href="#redes"><span class="ic">${IC.redes}</span>Comunicação</a>
  <a href="#mundo"><span class="ic">${IC.mundo}</span>Igreja no mundo</a>
  <a href="#ajustes" class="largo"><span class="ic">${IC.dept}</span>Departamentos e líderes</a>
  <section class="part" aria-labelledby="partt">
    <h2 id="partt">Participe</h2>
    <div>
      <a href="#perfil"><span class="n" id="nperfil"></span><span class="ic">${IC.perfil}</span><span>Meu perfil<small>cadastro de líderes e equipes</small></span></a>
      <a href="#novo-evento"><span class="ic">${IC.novoev}</span><span>Cadastrar evento<small>ou atividade na igreja</small></span></a>
      <a href="#enviar-escala" class="largo2"><span class="ic">${IC.envesc}</span><span>Enviar escala<small>mande a escala do seu departamento para a Gisely</small></span></a>
      <a href="#equipes" class="largo2"><span class="ic">${IC.contatos}</span><span>Equipes<small>fale com líderes e membros pelo WhatsApp</small></span></a>
    </div>
  </section>
  <section class="ctrl so-admin" aria-labelledby="ctrlt">
    <h2 id="ctrlt">Controle da Gisely</h2>
    <div>
      <a href="#atencao"><span class="n" id="nat"></span><span class="ic">${IC.atencao}</span><span>Atenção<small>acompanhamento da Gisely</small></span></a>
      <a href="#recados"><span class="n" id="nrec"></span><span class="ic">${IC.recados}</span><span>Lembretes e atividades<small>checklist da Gisely</small></span></a>
      <a href="#aprovacoes" id="tapr" class="largo2" hidden><span class="n" id="napr"></span><span class="ic">${IC.aprov}</span><span>Aprovações<small>cadastros, eventos e escalas em análise</small></span></a>
    </div>
  </section>
</nav>
<p class="atual so-lider" id="atual"></p>
<a class="instalar" id="instalar" href="instalar.html" hidden>Como instalar o app no celular</a>`;
inicio.querySelector('.topo').insertAdjacentHTML('afterend', '<div id="avcad" hidden></div>');
$('header').before(inicio);
// Quem já abriu pelo ícone instalado não precisa do "Como instalar"
if (!(matchMedia('(display-mode: standalone)').matches || navigator.standalone)) $('#instalar').hidden = false;

// Próximo sábado e contadores, a partir dos dados da liderança (chegam do Firebase só para quem tem acesso)
addEventListener('painel:dados', () => {
  const c = window.painel.dados();
  const d = new Date(hoje); while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
  const dia = ymd(d);
  const prog = (c.prog || []).find(p => p.data === dia);
  const evs = (c.ev || []).filter(e => e.data === dia || (e.dataFim && e.data <= dia && e.dataFim >= dia));
  const titulo = (prog && prog.titulo) || evs.map(e => e.titulo).join(' · ') || 'Culto de sábado';
  const ceia = /santa ceia/i.test(titulo + ' ' + evs.map(e => e.titulo + ' ' + (e.obs || '')).join(' '));
  const p = $('#prox');
  p.querySelector('small').textContent = (dia === ymd(hoje) ? 'Hoje' : 'Próximo sábado') + ' · ' + d.getDate() + ' de ' + MESES[d.getMonth()] + ' · ' + (ceia ? '9h' : '9h30');
  p.querySelector('strong').textContent = titulo;
  if (!p.querySelector('em')) { const em = document.createElement('em'); em.textContent = 'Ver programação e escala ›'; p.append(em); }
  const nA = (c.alerta || []).filter(a => !a.resolvido).length, nR = window.painel.pendentes ? window.painel.pendentes() : (c.rec || []).filter(r => !r.feito).length;
  $('#nat').textContent = nA || ''; $('#nrec').textContent = nR || '';
  if (c.em) { const a = new Date(c.em); $('#atual').textContent = 'Dados atualizados em ' + longa(a).toLowerCase() + ', às ' + a.getHours() + 'h' + pad(a.getMinutes()) + '.'; }
});

// Agenda oficial: o boletim ilustrado (agenda-oficial/boletim.json, montado por agenda-oficial/boletim.js) e o PDF dele,
// que o robô do GitHub gera a partir de agenda-oficial/imprimir.html. Itens com data passada somem sozinhos.
const agof = document.createElement('section');
agof.id = 'agof';
agof.className = 'band';
agof.innerHTML = `<div class="wrap agw">
  <h2 class="sr-only">Agenda oficial</h2>
  <div class="agbts"><a class="xbt pri" id="agpdf" href="agenda-oficial/agenda-oficial.pdf" target="_blank" rel="noopener">${IC.pdf}Abrir em PDF</a><button type="button" class="xbt" id="agcomp" hidden>${IC.compartilhar}Compartilhar</button></div>
  <div id="agsl"><p class="empty">Carregando…</p></div>
</div>`;
$('header').before(agof);
let agChave = null;
function agenda() {
  fetch('agenda-oficial/boletim.json', { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
    if (!window.Boletim) throw 0;
    const v = encodeURIComponent(String(j.atualizada || ''));
    $('#agpdf').href = 'agenda-oficial/agenda-oficial.pdf?v=' + v;
    const k = Boletim.chave(j);
    if (agChave === k) return;
    agChave = k;
    Boletim.montar($('#agsl'), j, { base: 'agenda-oficial/' });
  }).catch(() => { if (!agChave) $('#agsl').innerHTML = '<p class="empty">Não foi possível carregar a agenda agora. Verifique a internet ou toque em “Abrir em PDF”.</p>'; });
}
if (navigator.share) {
  $('#agcomp').hidden = false;
  $('#agcomp').addEventListener('click', () => navigator.share({ title: 'Agenda oficial · Adventistas Botafogo', text: 'Agenda oficial da Igreja Adventista de Botafogo', url: new URL('#agenda-oficial', location.href).href }).catch(() => {}));
}

// Menu de baixo
const tabs = $('#tabs');
for (const a of tabs.querySelectorAll('a')) a.classList.add('orig');
tabs.insertAdjacentHTML('beforeend', `
  <a class="it" href="#inicio" data-v="inicio">${IC.inicio}Início</a>
  <a class="it so-membro" href="#agenda-oficial" data-v="agof">${IC.agof}Agenda oficial</a>
  <a class="it so-membro" href="#ajustes">${IC.dept}Líderes</a>
  <a class="it so-membro" href="#perfil">${IC.perfil}Entrar</a>
  <a class="it so-lider" href="#calendario">${IC.agenda}Agenda</a>
  <a class="it so-lider" href="#escalas">${IC.escalas}Escalas</a>
  <a class="it so-lider" href="#eventos">${IC.eventos}Eventos</a>
  <button class="it so-lider" type="button" id="btmais" aria-expanded="false" aria-controls="mais">${IC.mais}Mais</button>`);
document.body.insertAdjacentHTML('beforeend', `
  <div id="veu" hidden></div>
  <div id="mais" hidden role="menu">
    <a href="#agenda-oficial" role="menuitem">${IC.agof}Agenda oficial</a>
    <a href="#semana" role="menuitem">${IC.prog}Programação do sábado</a>
    <a href="#redes" role="menuitem">${IC.redes}Comunicação · planos de divulgação e redes sociais</a>
    <a href="#mundo" role="menuitem">${IC.mundo}Igreja no mundo</a>
    <a href="#ajustes" role="menuitem">${IC.dept}Departamentos e líderes</a>
    <a href="#perfil" role="menuitem">${IC.perfil}Meu perfil</a>
    <a href="#novo-evento" role="menuitem">${IC.novoev}Cadastrar evento ou atividade</a>
    <a href="#enviar-escala" role="menuitem">${IC.envesc}Enviar escala para a Gisely</a>
    <a href="#equipes" role="menuitem">${IC.contatos}Equipes · fale com líderes e membros pelo WhatsApp</a>
    <a href="#aprovacoes" role="menuitem" id="mapr" class="so-admin" hidden>${IC.aprov}Aprovações · controle da Gisely</a>
    <a href="#atencao" role="menuitem" class="so-admin">${IC.atencao}Atenção · controle da Gisely</a>
    <a href="#recados" role="menuitem" class="so-admin">${IC.recados}Lembretes e atividades · controle da Gisely</a>
  </div>`);
const mais = (abrir) => { $('#mais').hidden = !abrir; $('#veu').hidden = !abrir; $('#btmais').setAttribute('aria-expanded', abrir); };
$('#btmais').addEventListener('click', () => mais($('#mais').hidden));
$('#veu').addEventListener('click', () => mais(false));
$('#mais').addEventListener('click', e => { if (e.target.closest('a')) mais(false); });
// Tocar em outro botão do menu de baixo (Início, Agenda, Escalas...) também fecha a janelinha do "Mais"
tabs.addEventListener('click', e => { const b = e.target.closest('a, button'); if (b && b.id !== 'btmais') mais(false); });
addEventListener('hashchange', () => mais(false));
addEventListener('keydown', e => { if (e.key === 'Escape') mais(false); });

// Qual tela está aberta, e quem pode abrir cada uma
const LIVRES = ['', '#', '#inicio', '#perfil', '#agenda-oficial', '#ajustes'];
const SO_ADMIN = ['#atencao', '#recados', '#aprovacoes'];
const ehInicio = () => ['', '#', '#inicio'].includes(location.hash);
function guarda() {
  const n = nivel(), h = location.hash;
  if ((n === 'membro' && !LIVRES.includes(h)) || (n !== 'admin' && SO_ADMIN.includes(h))) { location.replace('#inicio'); return true; }
  return false;
}
function marca() {
  if (guarda()) return;
  const ini = ehInicio(), ag = location.hash === '#agenda-oficial';
  document.body.classList.toggle('inicio', ini);
  document.body.classList.toggle('agof', ag);
  if (ag) agenda();
  for (const a of tabs.querySelectorAll('.it[data-v]')) {
    const on = a.dataset.v === 'inicio' ? ini : ag;
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
}
addEventListener('hashchange', () => { marca(); scrollTo({ top: 0 }); });
addEventListener('cadastro:nivel', marca);
marca();

// Departamentos e líderes (aberta para todos: só nome, cargo e foto; o WhatsApp fica em Equipes, só para a liderança).
// Mostra a lista de cultos só para leitura, e só para a liderança (os departamentos já aparecem na lista de líderes)
const vaj = document.getElementById('v-ajustes');
const listaDept = () => {
  if (vaj.querySelector('.dlist')) return;
  const cd = vaj.querySelector('#cd'), cc = vaj.querySelector('#cc');
  if (!cd || !cc) return;
  const li = t => t.split('\n').map(x => x.trim()).filter(Boolean).map(x => '<li>' + esc(x) + '</li>').join('');
  const d = document.createElement('div'); d.className = 'dlist so-lider';
  d.innerHTML = '<h3>Cultos e programações</h3><ul>' + li(cc.value) + '</ul>';
  vaj.append(d);
};
new MutationObserver(listaDept).observe(vaj, { childList: true });
listaDept();

// Atenção e Recados: aviso de que é a área de controle da Gisely
const notaCtrl = {
  'v-atencao': 'Controle da Gisely: assuntos que você está acompanhando. Só você vê esta área.',
  'v-recados': 'Controle da Gisely: seus lembretes e atividades. Só você vê esta área e só você marca.'
};
for (const [id, txt] of Object.entries(notaCtrl)) {
  const v = document.getElementById(id);
  const pôr = () => { if (v.querySelector('.ctrlnota')) return; const p = document.createElement('p'); p.className = 'ctrlnota'; p.textContent = txt; const h = v.querySelector('.bar'); if (h) h.after(p); else v.prepend(p); };
  new MutationObserver(pôr).observe(v, { childList: true }); pôr();
}

// Escalas: atalho para os líderes enviarem a escala do departamento
const vesc = document.getElementById('v-escalas');
const notaEsc = () => {
  if (vesc.querySelector('.escnota')) return;
  const h = vesc.querySelector('.bar'); if (!h) return;
  const a = document.createElement('a'); a.className = 'escnota'; a.href = '#enviar-escala';
  a.innerHTML = `<span class="ic">${IC.envesc}</span><span><b>É líder de departamento?</b> Envie a sua escala para a Gisely pelo app ou pelo WhatsApp.</span><span aria-hidden="true">›</span>`;
  h.after(a);
};
new MutationObserver(notaEsc).observe(vesc, { childList: true });
notaEsc();

// Programação: tira as linhas de prazo de recados (são do controle da Gisely)
const vsem = document.getElementById('v-semana');
const semRecados = () => {
  for (const h of vsem.querySelectorAll('.day .it > .h')) {
    if (h.textContent.trim() !== 'Prazo') continue;
    const it = h.parentElement, box = it.parentElement; it.remove();
    if (!box.querySelector('.it')) box.innerHTML = '<div class="empty">Nada marcado.</div>';
  }
};
new MutationObserver(semRecados).observe(vsem, { childList: true });
semRecados();
}
