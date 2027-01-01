// Agenda oficial: monta o boletim ilustrado a partir de agenda-oficial/boletim.json.
// Usado pelo app (tela #agenda-oficial) e por agenda-oficial/imprimir.html (de onde o robô gera o PDF).
// Evento com "video" mostra o vídeo no app (a "img" vira a capa); no PDF fica só a imagem.
// Itens com data passada somem sozinhos: eventos no fim do dia do evento; os demais em "ate".
// Evento com "quando" mostra esse texto no lugar da data e da hora (ex.: venda de livros); "inicio" só ordena e "ate" diz quando sai.
// Evento com "destaqueAte" sobe para a seção Destaque até essa hora. Destaque com "foraAte" fica, até essa hora,
// numa seção própria depois dos eventos (título em "secao"), e depois volta para o Destaque.
// Evento com "secao": "estudo" vai para a seção "Para ler e estudar", na ordem em que está no JSON
// (com "destaqueAte", fica no Destaque até essa hora e só depois vai para lá).
(function () {
  const TZ = 'America/Sao_Paulo';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const url = u => /^(https?:|mailto:|tel:)/i.test(String(u || '')) ? esc(u) : '#';
  // Partes da data no fuso de Brasília (funciona igual no celular e no robô, que roda em UTC)
  const partes = d => {
    const o = {};
    for (const p of new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d)) o[p.type] = p.value;
    return o;
  };
  const hora = p => parseInt(p.hour, 10) + 'h' + (p.minute !== '00' ? p.minute : '');
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const diaLongo = d => { const p = partes(d); return cap(p.weekday) + ', ' + p.day + ' de ' + p.month; };
  const fimDoDia = d => { const p = partes(d); return new Date(new Date(d).getTime() + ((23 - parseInt(p.hour, 10)) * 60 + (59 - parseInt(p.minute, 10)) + 1) * 60000); };
  const vale = (it, agora) => {
    if (it.desde && agora < new Date(it.desde)) return false;
    if (it.ate) return agora < new Date(it.ate);
    if (it.inicio) return agora < fimDoDia(new Date(it.inicio));
    return true;
  };

  const IC = {
    cal: '<path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/>',
    pin: '<path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
    play: '<rect x="2.5" y="5" width="19" height="14" rx="4"/><path d="m10 9 5 3-5 3V9Z" fill="currentColor"/>',
    mapa: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z"/><path d="M9 4v14M15 6v14"/>',
    seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    alerta: '<path d="M12 8v5M12 16.5v.5"/><circle cx="12" cy="12" r="9"/>',
    traducao: '<path d="M4 6h9M8.5 4v2M6 6c.5 3 2.5 5.5 5.5 7M11 6c-.6 3.5-3 6.5-6.5 8"/><path d="m12 20 4-9 4 9M13.5 17h5"/>',
    app: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    whatsapp: '<path d="M4 20l1.3-4A8 8 0 1 1 8 18.7L4 20Z"/><path d="M9 9.2c0 2.9 2.9 5.8 5.8 5.8l1.2-1.4-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2L9 9.2Z" fill="currentColor" stroke="none"/>',
    fone: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="6" rx="1.5"/><rect x="16.5" y="14" width="4.5" height="6" rx="1.5"/>'
  };
  const svg = (n, cls) => `<svg class="${cls || 'bi'}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;
  const botao = (rot, u, ic, curta, pri) => `<a class="bbt${pri ? ' pri' : ''}" href="${url(u)}" target="_blank" rel="noopener">${svg(ic)}<span>${esc(rot)}</span></a>${curta ? `<span class="burl">${esc(curta)}</span>` : ''}`;
  const det = (rot, corpo, aberto) => `<details class="bmais"${aberto ? ' open' : ''}><summary><span class="abre">${esc(rot)}</span><span class="fecha">Mostrar menos</span></summary><div class="bmc">${corpo}</div></details>`;

  function destaque(d, base, imp) {
    const m = d.marco ? (() => { const dt = new Date(d.marco.inicio), p = partes(dt); return `<div class="bmarco"><div class="bdia"><b>${esc(p.day)}</b><span>${esc(p.month.slice(0, 3))}</span></div><div><b>${esc(diaLongo(dt))} · ${esc(hora(p))}</b><span>${esc(d.marco.texto)}</span></div></div>`; })() : '';
    const v = d.versiculo ? `<figure class="bvers"><figcaption>${esc(d.versiculo.rotulo)}</figcaption><blockquote>${esc(d.versiculo.texto)}</blockquote><cite>${esc(d.versiculo.ref)}${d.versiculo.versao ? ' · ' + esc(d.versiculo.versao) : ''}</cite></figure>` : '';
    const mais = (d.mais || []).map(t => `<p>${esc(t)}</p>`).join('');
    return `<article class="bdest" id="b-${esc(d.id)}">
      ${d.img ? `<div class="bfoto"><img src="${esc(base + d.img)}" alt="${esc(d.alt)}" width="1400" height="933" loading="eager" decoding="async"><span class="bselo">${esc(d.selo)}</span></div>` : ''}
      <div class="bcorpo">
        <h3>${esc(d.titulo)}</h3>
        ${d.sub ? `<p class="bsub">${esc(d.sub)}</p>` : ''}
        ${m}
        ${imp ? `<div class="btxt">${mais}</div>${v}` : `<p class="btxt">${esc(d.resumo)}</p>${mais || v ? det('Ler mais', mais + v) : ''}`}
      </div>
    </article>`;
  }

  function evento(e, base, imp, ig) {
    const dt = new Date(e.inicio), p = partes(dt);
    const prog = e.programa ? e.programa.partes.map(pt => `<div class="bprog"><h4>${esc(pt.titulo)}</h4><ol>${pt.momentos.map(mo => `<li><b>${esc(mo.momento)}</b>${mo.pecas.length ? `<ul>${mo.pecas.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ol></div>`).join('') : '';
    const itens = e.itens ? `<ul class="bitens">${e.itens.map(x => `<li><b>${esc(x.titulo)}</b><span>${esc(x.texto).replace(/@/g, '<wbr>@')}</span></li>`).join('')}</ul>` : '';
    const bts = [...(e.botoes || []).map((b, i) => botao(b.rotulo, b.url, b.ic || 'seta', imp ? b.curta : '', i === 0)), e.youtube && ig.youtube ? botao('Assistir no YouTube', ig.youtube, 'play', imp ? ig.youtubeCurto : '', true) : '', ig.mapa && !imp && !e.online ? botao('Como chegar', ig.mapa, 'mapa') : ''].filter(Boolean).map(b => `<div class="bbtw">${b}</div>`).join('');
    return `<article class="bev${e.retrato ? ' ret' : ''}" id="b-${esc(e.id)}">
      ${e.video && !imp ? `<div class="bart"><video src="${esc(base + e.video)}"${e.img ? ` poster="${esc(base + e.img)}"` : ''} controls playsinline preload="none" width="1400" height="788" aria-label="${esc(e.alt)}"></video></div>` : e.img ? `<div class="bart"><img src="${esc(base + e.img)}" alt="${esc(e.alt)}" ${e.retrato ? 'width="900" height="1125"' : 'width="1400" height="788"'} loading="${imp ? 'eager' : 'lazy'}" decoding="async">${e.selo ? `<span class="bselo">${esc(e.selo)}</span>` : ''}</div>` : ''}
      <div class="bcorpo">
        <div class="bcab">${e.quando ? '' : `<div class="bdia"><b>${esc(p.day)}</b><span>${esc(p.month.slice(0, 3))}</span></div>`}<div><h3>${esc(e.titulo)}</h3>${e.sub ? `<p class="bsub">${esc(e.sub)}</p>` : ''}</div></div>
        <ul class="binfo"><li>${svg('cal')}<span>${e.quando ? esc(e.quando) : `${esc(diaLongo(dt))}, às ${esc(hora(p))}`}</span></li>${e.local ? `<li>${svg('pin')}<span>${esc(e.local)}</span></li>` : ''}</ul>
        ${e.texto ? `<p class="btxt">${esc(e.texto)}</p>` : ''}
        ${itens}
        ${e.aviso ? `<p class="baviso">${svg('alerta')}<span>${esc(e.aviso)}</span></p>` : ''}
        ${bts ? `<div class="bbts">${bts}</div>` : ''}
        ${prog && !imp ? det(e.programa.rotulo || 'Ver o programa', prog) : ''}
      </div>
      ${prog && imp ? `<div class="bprogs"><h4 class="bprt">Programa</h4>${prog}</div>` : ''}
    </article>`;
  }

  function servico(s, imp) {
    const passos = s.passos ? `<ol class="bpassos">${s.passos.map((t, i) => `<li><b>${i + 1}</b>${esc(t)}</li>`).join('')}</ol>` : '';
    const idi = s.idiomas ? `<div class="bidi">${s.idiomas.map(x => `<p lang="${esc(x.lingua)}">${esc(x.texto)}</p>`).join('')}</div>` : '';
    return `<article class="bsv" id="b-${esc(s.id)}">
      <div class="bic">${svg(s.ic, 'bi')}</div>
      <div class="bsvc">
        <h3>${esc(s.titulo)}</h3>
        <p class="btxt">${esc(s.texto)}</p>
        ${passos}${idi}
        ${s.botao ? `<div class="bbts"><div class="bbtw">${botao(s.botao.rotulo, s.botao.url, s.ic === 'whatsapp' ? 'whatsapp' : 'seta', imp ? s.botao.curta : '', true)}</div></div>` : ''}
      </div>
    </article>`;
  }

  // el: onde desenhar; d: o JSON; o: { base: caminho até agenda-oficial/, impressao: true|false, agora: Date }
  function montar(el, d, o) {
    o = o || {};
    const base = o.base || '', imp = !!o.impressao, agora = o.agora || new Date(), ig = d.igreja || {};
    const dest0 = (d.destaque || []).filter(x => vale(x, agora)), fora = x => x.foraAte && agora < new Date(x.foraAte);
    const dest = dest0.filter(x => !fora(x)), destFora = dest0.filter(fora);
    const validos = (d.eventos || []).filter(x => vale(x, agora)), ehEstudo = e => e.secao === 'estudo';
    const todos = validos.filter(e => !ehEstudo(e)).sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
    const emDest = e => e.destaqueAte && agora < new Date(e.destaqueAte);
    const evDest = validos.filter(emDest), evs = todos.filter(e => !emDest(e));
    const estudo = validos.filter(e => ehEstudo(e) && !emDest(e));
    const svs = (d.servicos || []).filter(x => vale(x, agora));
    const at = d.atualizada ? new Date(d.atualizada) : null, pa = at && partes(at);
    const sec = (id, t, corpo) => corpo ? `<section class="bsec" aria-labelledby="bs-${id}"><h2 class="btit" id="bs-${id}"><span>${esc(t)}</span></h2>${corpo}</section>` : '';
    el.innerHTML = `<div class="bol${imp ? ' imp' : ''}">
      <div class="bcapa">
        <div class="bmarca"><img src="${esc(base)}img/simbolo.png" alt="" width="96" height="96"><img class="bwm" src="${esc(base)}img/adventistas-botafogo.svg" alt="Adventistas Botafogo" width="1330" height="350"></div>
        <p class="bkick">Igreja Adventista do Sétimo Dia</p>
        <h2 class="bh1">Agenda oficial</h2>
        <p class="blead">Eventos e avisos da nossa igreja</p>
        ${pa ? `<p class="bat">Atualizada em ${esc(p2(pa))}</p>` : ''}
      </div>
      ${sec('dest', 'Destaque', evDest.map(x => evento(x, base, imp, ig)).join('') + dest.map(x => destaque(x, base, imp)).join(''))}
      ${sec('ev', 'Próximos eventos', evs.map(x => evento(x, base, imp, ig)).join(''))}
      ${sec('est', 'Para ler e estudar', estudo.map(x => evento(x, base, imp, ig)).join(''))}
      ${destFora.map((x, i) => sec('df' + i, x.secao || 'Também em destaque', destaque(x, base, imp))).join('')}
      ${sec('sv', 'Serviços e contato', svs.length ? `<div class="bsvs">${svs.map(x => servico(x, imp)).join('')}</div>` : '')}
      <footer class="brod">
        <img src="${esc(base)}img/simbolo.png" alt="" width="48" height="48">
        <div><b>${esc(ig.nome || '')}</b><span>${esc(ig.endereco || '')}</span><span>${esc(ig.cultos || '')}</span>${ig.youtube ? `<a href="${url(ig.youtube)}" target="_blank" rel="noopener">${esc(ig.youtubeCurto || ig.youtube)}</a>` : ''}</div>
      </footer>
    </div>`;
    return { destaque: dest0.length + evDest.length, eventos: evs.length, servicos: svs.length };
  }
  const p2 = p => p.weekday + ', ' + p.day + ' de ' + p.month + ' de ' + p.year;

  window.Boletim = { montar, chave: (d, agora) => [d.atualizada, ...['destaque', 'eventos', 'servicos'].flatMap(k => (d[k] || []).filter(x => vale(x, agora || new Date())).map(x => x.id))].join('|') };
})();
