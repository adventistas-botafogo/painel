# Instruções para o Claude

- Este repositório é **público** (o app fica no GitHub Pages). Não coloque aqui dados da liderança.
- Os dados (escalas, eventos, programações, recados, alertas, resumos) ficam no repositório **privado**
  `giselychagas/painel-dados`, no arquivo `dados.json`. Quando a Gisely pedir para atualizar dados, adicione esse
  repositório à sessão e edite lá; o robô de lá publica no Firebase (`painel/dados` e `painel/controle`).
- Níveis de acesso: membro (padrão, sem login), lider (perfil aprovado), admin (a Gisely, em `admins/`).
  Na tela: classes `so-lider`, `so-admin`, `so-membro` (app.css) e `confereNivel()` em cadastro.js.
  A proteção de verdade é o `firestore.rules`.
- Agenda oficial: o robô `.github/workflows/site.yml` baixa o Google Slides "Anúncios" (segredo `AGENDA_OFICIAL_ID`),
  gera o PDF e as imagens em `agenda-oficial/` e publica o site. Roda todo dia às 6h17 e 18h17 (Brasília).
- Passo a passo de configuração: `COMO-ABRIR-O-APP-PARA-TODOS.md`.
- Aba Comunicação (`#redes`, só liderança): abas "Planos de divulgação" e "Redes sociais". Os planos vêm do campo
  `plano` do `dados.json` privado; as artes ficam em `artes/<pasta>/` aqui; envios e checklist (só a Gisely marca; líderes veem) ficam no
  Firestore em `comunicacao_feito` (regra no `firestore.rules`).
