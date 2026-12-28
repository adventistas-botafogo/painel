# Instruções para o Claude

- Este repositório é **público** (o app fica no GitHub Pages, em app.adventistasbotafogo.org.br). Não coloque aqui dados da liderança.
- Os repositórios ficam na organização **adventistas-botafogo** (`adventistas-botafogo/painel` e `adventistas-botafogo/painel-dados`).
- Os dados (escalas, eventos, programações, recados, alertas, resumos) ficam no repositório **privado**
  `adventistas-botafogo/painel-dados`, no arquivo `dados.json`. Quando a Gisely pedir para atualizar dados, adicione esse
  repositório à sessão e edite lá; o robô de lá publica no Firebase (`painel/dados` e `painel/controle`).
- Níveis de acesso: membro (padrão, sem login), lider (perfil aprovado), admin (a Gisely, em `admins/`).
  Na tela: classes `so-lider`, `so-admin`, `so-membro` (app.css) e `confereNivel()` em cadastro.js.
  A proteção de verdade é o `firestore.rules`.
- Agenda oficial (`#agenda-oficial`, aberta a todos): boletim ilustrado. Conteúdo em `agenda-oficial/boletim.json`
  (público: só o que já é anunciado no culto), imagens em `agenda-oficial/img/`, montado por `agenda-oficial/boletim.js`
  + `boletim.css`. Fonte: o Google Slides "Boletim do aplicativo" (conta da igreja); a Gisely avisa quando muda e o Claude
  atualiza o JSON/imagens (o robô NÃO baixa os slides). Eventos somem no fim do dia (`inicio`); outros itens em `ate`.
  Materiais de leitura e estudo (plano de leitura, box Jesus, lição e curso) levam `"secao": "estudo"` e aparecem em "Para ler e estudar".
  O robô `.github/workflows/site.yml` gera o PDF de `agenda-oficial/imprimir.html` com `.github/boletim-pdf.cjs`
  (todo dia 6h17 e 18h17). Depois de editar, rode `node .github/boletim-pdf.cjs .` para atualizar o PDF do repositório.
- Observações das escalas: ao aprovar uma escala enviada, frases como "começa às 9h" e o campo Observações vão para a caixa
  "Observações que aparecem na escala"; ficam em `escalas_app/<envio>-nota` (`nota`, `dept`, `meses`) e aparecem no departamento,
  por data e no texto do WhatsApp.
- Passo a passo de configuração: `COMO-ABRIR-O-APP-PARA-TODOS.md`.
- Aba Comunicação (`#redes`, só liderança): abas "Semana", "Planos de divulgação" e "Redes sociais". "Redes sociais" tem uma aba por
  Instagram (`PERFIS` no index.html: @adventistasbotafogo e @jovensbotafogo); cada post tem o campo `perfil`
  ("Adventistas Botafogo" ou "Jovens Botafogo"; sem o campo, conta como do oficial). Posts somem sozinhos
  quando a data do evento ligado (ou das artes, ou do próprio post) já passou (`postVivo`). Os planos vêm do campo
  `plano` do `dados.json` privado (plano com `tipo: "semana"` vai para a aba "Semana": um item de `cronograma` por dia, com `pecas` separadas por `canal`: grupo, feed, stories, igreja, gravacao; peça com `ref: "plano:item"` reaproveita a mensagem e o "Enviado" de outro plano; `inicio`, `periodo` e caminhos completos nas artes); plano sem datas ainda pode ficar só com `materiais` (cronograma vazio): cada grupo aceita `msg` (legenda com botão de copiar, título em `msgTit`) e `links` (`[{t,url}]`); as artes ficam em `artes/<pasta>/` aqui; envios e checklist (só a Gisely marca; líderes veem) ficam no
  Firestore em `comunicacao_feito` (regra no `firestore.rules`).
- Legendas e textos: não dar títulos/cargos aos pastores (nada de "pastor sênior", "pastor adjunto"); citar só o nome (ex.: "Pr. Patrick Duarte").
- Artes de posts: **todo post leva o logo Adventistas Botafogo em todos os slides, sempre** (feed, Stories, imagem e vídeo), mesmo quando
  já houver o logo de uma campanha. Arquivo: `agenda-oficial/img/adventistas-botafogo.svg`. Conferir slide por slide antes de entregar.
