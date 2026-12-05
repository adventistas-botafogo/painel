// Camada "aplicativo" do Painel Adventistas Botafogo: tela de Início em grade,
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
  mais: svg('<circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/>')
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const DIAS = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const longa = d => DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()];

// Tela de Início
const hoje = new Date();
const inicio = document.createElement('div');
inicio.id = 'inicio';
inicio.innerHTML = `
<div class="topo">
  <div class="marca"><img src="icones/icone-192.png" alt=""><div><b>Adventistas Botafogo</b><span class="dep">Departamento de Programação e Comunicação</span><span>${esc(longa(hoje))}</span></div></div>
  <p class="resp">Responsável: Gisely Chagas · Contato (22) 99834-2568</p>
  <a class="prox" href="#semana" id="prox"><small>Próximo sábado</small><strong>Carregando…</strong></a>
</div>
<nav class="grade" aria-label="Atalhos">
  <a href="#semana"><span class="ic">${IC.prog}</span>Programação</a>
  <a href="#escalas"><span class="ic">${IC.escalas}</span>Escalas</a>
  <a href="#eventos"><span class="ic">${IC.eventos}</span>Eventos</a>
  <a href="#calendario"><span class="ic">${IC.agenda}</span>Agenda</a>
  <a href="#redes"><span class="ic">${IC.redes}</span>Redes sociais</a>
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
  <section class="ctrl" aria-labelledby="ctrlt">
    <h2 id="ctrlt">Controle da Gisely</h2>
    <div>
      <a href="#atencao"><span class="n" id="nat"></span><span class="ic">${IC.atencao}</span><span>Atenção<small>acompanhamento da Gisely</small></span></a>
      <a href="#recados"><span class="n" id="nrec"></span><span class="ic">${IC.recados}</span><span>Recados<small>lembretes da Gisely</small></span></a>
      <a href="#aprovacoes" id="tapr" class="largo2" hidden><span class="n" id="napr"></span><span class="ic">${IC.aprov}</span><span>Aprovações<small>cadastros, eventos e escalas em análise</small></span></a>
    </div>
  </section>
</nav>
<p class="atual" id="atual"></p>`;
inicio.querySelector('.topo').insertAdjacentHTML('afterend', '<div id="avcad" hidden></div>');
$('header').before(inicio);

// Próximo sábado e data da cópia, lidos da mesma cópia de dados do painel
fetch('dados.json', { cache: 'no-store' }).then(r => r.json()).then(c => {
  const d = new Date(hoje); while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
  const dia = ymd(d);
  const prog = (c.prog || []).find(p => p.data === dia);
  const evs = (c.ev || []).filter(e => e.data === dia || (e.dataFim && e.data <= dia && e.dataFim >= dia));
  const titulo = (prog && prog.titulo) || evs.map(e => e.titulo).join(' · ') || 'Culto de sábado';
  const ceia = /santa ceia/i.test(titulo + ' ' + evs.map(e => e.titulo + ' ' + (e.obs || '')).join(' '));
  const p = $('#prox');
  p.querySelector('small').textContent = (dia === ymd(hoje) ? 'Hoje' : 'Próximo sábado') + ' · ' + d.getDate() + ' de ' + MESES[d.getMonth()] + ' · ' + (ceia ? '9h' : '9h30');
  p.querySelector('strong').textContent = titulo;
  const em = document.createElement('em'); em.textContent = 'Ver programação e escala ›'; p.append(em);
  const nA = (c.alerta || []).filter(a => !a.resolvido).length, nR = (c.rec || []).filter(r => !r.feito).length;
  $('#nat').textContent = nA || ''; $('#nrec').textContent = nR || '';
  if (c.em) { const a = new Date(c.em); $('#atual').textContent = 'Dados atualizados em ' + longa(a).toLowerCase() + ', às ' + a.getHours() + 'h' + pad(a.getMinutes()) + '.'; }
}).catch(() => { $('#prox strong').textContent = 'Abra o app com internet para carregar.'; });

// Menu de baixo
const tabs = $('#tabs');
for (const a of tabs.querySelectorAll('a')) a.classList.add('orig');
tabs.insertAdjacentHTML('beforeend', `
  <a class="it" href="#inicio" data-v="inicio">${IC.inicio}Início</a>
  <a class="it" href="#calendario">${IC.agenda}Agenda</a>
  <a class="it" href="#escalas">${IC.escalas}Escalas</a>
  <a class="it" href="#eventos">${IC.eventos}Eventos</a>
  <button class="it" type="button" id="btmais" aria-expanded="false" aria-controls="mais">${IC.mais}Mais</button>`);
document.body.insertAdjacentHTML('beforeend', `
  <div id="veu" hidden></div>
  <div id="mais" hidden role="menu">
    <a href="#semana" role="menuitem">${IC.prog}Programação do sábado</a>
    <a href="#redes" role="menuitem">${IC.redes}Redes sociais</a>
    <a href="#mundo" role="menuitem">${IC.mundo}Igreja no mundo</a>
    <a href="#ajustes" role="menuitem">${IC.dept}Departamentos e líderes</a>
    <a href="#perfil" role="menuitem">${IC.perfil}Meu perfil</a>
    <a href="#novo-evento" role="menuitem">${IC.novoev}Cadastrar evento ou atividade</a>
    <a href="#enviar-escala" role="menuitem">${IC.envesc}Enviar escala para a Gisely</a>
    <a href="#equipes" role="menuitem">${IC.contatos}Equipes · fale com líderes e membros pelo WhatsApp</a>
    <a href="#aprovacoes" role="menuitem" id="mapr" hidden>${IC.aprov}Aprovações · controle da Gisely</a>
    <a href="#atencao" role="menuitem">${IC.atencao}Atenção · controle da Gisely</a>
    <a href="#recados" role="menuitem">${IC.recados}Recados · controle da Gisely</a>
  </div>`);
const mais = (abrir) => { $('#mais').hidden = !abrir; $('#veu').hidden = !abrir; $('#btmais').setAttribute('aria-expanded', abrir); };
$('#btmais').addEventListener('click', () => mais($('#mais').hidden));
$('#veu').addEventListener('click', () => mais(false));
$('#mais').addEventListener('click', e => { if (e.target.closest('a')) mais(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') mais(false); });

// Qual tela está aberta
const ehInicio = () => ['', '#', '#inicio'].includes(location.hash);
function marca() {
  const ini = ehInicio();
  document.body.classList.toggle('inicio', ini);
  const ini_a = tabs.querySelector('[data-v=inicio]');
  if (ini) ini_a.setAttribute('aria-current', 'page'); else ini_a.removeAttribute('aria-current');
}
addEventListener('hashchange', () => { marca(); scrollTo({ top: 0 }); });
marca();

// Departamentos e líderes: mostra a lista de cultos só para leitura (os departamentos já aparecem na lista de líderes)
const vaj = document.getElementById('v-ajustes');
const listaDept = () => {
  if (vaj.querySelector('.dlist')) return;
  const cd = vaj.querySelector('#cd'), cc = vaj.querySelector('#cc');
  if (!cd || !cc) return;
  const li = t => t.split('\n').map(x => x.trim()).filter(Boolean).map(x => '<li>' + esc(x) + '</li>').join('');
  const d = document.createElement('div'); d.className = 'dlist';
  d.innerHTML = '<h3>Cultos e programações</h3><ul>' + li(cc.value) + '</ul>';
  vaj.append(d);
};
new MutationObserver(listaDept).observe(vaj, { childList: true });
listaDept();

// Atenção e Recados: aviso de que é a área de controle da Gisely
const notaCtrl = {
  'v-atencao': 'Área de controle da Gisely: assuntos que ela está acompanhando. Se algo envolver o seu departamento, fale com ela.',
  'v-recados': 'Área de controle da Gisely: os lembretes e pendências dela.'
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
