# Como ativar "Meu perfil", "Cadastrar evento" e "Aprovações"

O app fica no GitHub Pages, que só mostra páginas e não guarda nada que as pessoas enviam.
Para ter login, cadastro com foto e aprovação, o app usa o **Firebase** (do Google), no plano gratuito.
Enquanto o Firebase não estiver configurado, essas três áreas mostram "Esta área está sendo preparada"
e o resto do app funciona normalmente.

Leva uns 15 minutos. Use a sua conta Google.

## 1. Criar o projeto

1. Abra <https://console.firebase.google.com> e clique em **Criar um projeto**.
2. Nome: `painel-botafogo` (ou outro). Pode desligar o Google Analytics. Clique em **Criar projeto**.

## 2. Registrar o app e pegar a configuração

1. Na página inicial do projeto, clique no ícone **`</>`** (Web).
2. Apelido: `Painel`. **Não** marque "Firebase Hosting". Clique em **Registrar app**.
3. Vai aparecer um bloco `const firebaseConfig = { apiKey: "...", authDomain: "...", ... }`.
   **Copie esse bloco e mande para o Claude** (ou cole no arquivo `firebase-config.js`, no lugar de `null`).
   Esses dados não são senha, podem ficar públicos.

## 3. Ligar o login

1. No menu da esquerda: **Criação › Authentication › Vamos começar**.
2. Em **Método de login**, ative:
   - **E-mail/senha** (só a primeira chave) › Salvar.
   - **Google** › escolha seu e-mail de suporte › Salvar.
3. Em **Configurações › Domínios autorizados › Adicionar domínio**, adicione: `adventistas-botafogo.github.io`

## 4. Criar o banco de dados

1. No menu: **Criação › Firestore Database › Criar banco de dados**.
2. Local: **southamerica-east1 (São Paulo)**. Modo: **produção**. Criar.
3. Abra a aba **Regras**, apague tudo, cole o conteúdo do arquivo `firestore.rules` deste projeto e clique em **Publicar**.

## 5. Tornar você a pessoa que aprova

1. Depois que o app estiver com a configuração (passo 2), abra o app › **Meu perfil** › crie sua conta (Google ou e-mail).
2. No Firebase: **Authentication › Usuários**. Copie o **UID do usuário** da sua conta.
3. **Firestore Database › Dados › Iniciar coleção**:
   - ID da coleção: `admins`
   - ID do documento: cole o seu **UID**
   - Campo: `nome`, tipo string, valor `Gisely` › Salvar.
4. Feche e abra o app. Na tela de Início, em "Controle da Gisely", aparece **Aprovações**.

Para outra pessoa também aprovar (por exemplo, o pastor), repita o passo 5.3 com o UID dela.

## Como funciona depois de ativado

- **Meu perfil**: a pessoa entra (Google ou e-mail e senha) e preenche foto, nome completo, departamento
  (lista dos Departamentos e líderes), função, data de nascimento e WhatsApp. Fica **Em análise** até você aprovar.
  Se ela editar depois de aprovada, volta para análise.
- **Cadastrar evento**: só abre para quem tem perfil aprovado. Ao escolher a data, aparece o que já está marcado
  nesse dia (cultos, eventos da agenda e pedidos em análise). O pedido fica **Em análise**.
- **Aprovações**: você vê os perfis e eventos em análise, aprova ou marca como não aprovado (com motivo),
  e tem o botão **Avisar no WhatsApp** com a mensagem pronta.
- Evento aprovado entra sozinho em **Eventos**, **Calendário (Agenda)** e na **Programação** do app.
- **Avisos**: quando algo é aprovado, a pessoa vê um aviso na tela de Início e em Meu perfil, e recebe uma
  notificação no aparelho se tiver ativado os avisos e estiver com o app aberto ou em segundo plano.
  Notificação com o app totalmente fechado exige o plano pago do Firebase (Blaze, com Cloud Functions);
  dá para adicionar depois, se quiser.

## Observação sobre o painel do Claude

Os eventos aprovados ficam no Firebase e aparecem no app. Eles **não** entram automaticamente no painel
de planejamento do claude.ai. Se quiser que entrem lá também, é só pedir ao Claude para trazê-los na
próxima atualização do app.

## Aba "Equipes" (antiga "Perfis cadastrados")

Mostra cada departamento, na ordem da lista "Líderes 2027". Ao tocar no departamento aparecem o líder (quem está na
lista "Líderes 2027" daquele departamento) e os membros da equipe (quem fez o cadastro em "Meu perfil", escolheu esse
departamento e foi aprovado), com botão para abrir o WhatsApp de cada um. O WhatsApp do líder aparece quando ele tem
cadastro aprovado com o mesmo nome (primeiro e último nome) da lista; se ainda não tiver, aparece "Ainda não se cadastrou no app".
Para que os líderes aprovados (e não só a Gisely) consigam ver essa lista, cole de novo o conteúdo de `firestore.rules`
em Firebase › Firestore Database › **Regras** e clique em **Publicar**.


## Programação dos cultos (aba Programação)

- **Todo mundo**: na aba Programação, toca no dia da semana (os dias de culto, quarta, sábado e domingo,
  aparecem destacados; um pontinho mostra que já tem programação) e vê a programação no mesmo modelo do PDF.
  Tem o botão **Compartilhar PDF** (abre o WhatsApp e os outros apps do celular) e **Baixar PDF**.
- **Só a Gisely edita**: entre em **Meu perfil** com a sua conta. Aí aparecem os botões **Editar programação**
  e **Criar programação** no dia escolhido. Ninguém mais vê esses botões, e o banco recusa gravação de
  qualquer outra conta (regra `programacoes_app` em `firestore.rules`).
- **Para ativar**: cole de novo o conteúdo de `firestore.rules` em Firebase › Firestore Database › **Regras**
  e clique em **Publicar**. Sem isso, o botão Salvar avisa que não foi possível salvar.
- Atenção: a regra deixa editar quem estiver na coleção `admins`. Hoje é só você. Se um dia colocar outra
  pessoa lá para aprovar cadastros, ela também vai conseguir editar a programação.

Na edição, cada horário tem linhas de três tipos:
- **Momento**: atividade em negrito, detalhe (ex.: "(1 música)"), marca **Em pé** e responsável em vermelho.
  Louvor e Mensagem musical ficam com fundo verde; Estudo da Lição e Lição online com fundo amarelo
  (dá para trocar a cor em cada linha).
- **Música**: nome da música em vermelho.
- **Texto pequeno**: ex.: "Entrada dos Diáconos e recolhimento da oferta".

"Começar a partir de" copia uma programação anterior (por padrão a do mesmo dia da semana) e
"Recalcular horários pelos minutos" refaz todos os horários a partir do primeiro.

## Regras publicadas sozinhas (configurar uma vez só)

Com isto, sempre que o arquivo `firestore.rules` mudar, o GitHub publica as regras no Firebase sozinho.
Você não precisa mais colar as regras à mão.

1. Firebase › ícone de engrenagem › **Configurações do projeto** › aba **Contas de serviço** ›
   **Gerar nova chave privada** › **Gerar chave**. Baixa um arquivo `.json`.
2. GitHub › repositório `painel` › **Settings** › **Secrets and variables** › **Actions** › **New repository secret**.
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Secret: abra o arquivo `.json` baixado, copie **todo** o conteúdo e cole aqui › **Add secret**.
3. Apague o arquivo `.json` do computador ou do celular. Ele é uma senha: **nunca** mande no chat nem cole em outro lugar.
4. Para publicar agora: GitHub › **Actions** › **Regras do Firebase** › **Run workflow** (ou peça ao Claude).

## Enviar escala (líderes) e aprovação de escalas

- **Líderes**: na tela de Início, em "Participe", tocam em **Enviar escala**. Têm duas opções:
  1. **WhatsApp**: botão que abre a conversa com a Gisely, (22) 99834-2568. Não precisa de cadastro.
  2. **Pelo app** (precisa de perfil aprovado): escolhem o departamento e o mês, **digitam a escala** no campo
     e/ou **carregam o PDF** (até 5 MB). Acompanham a resposta em "Enviar escala" e em "Meu perfil", com aviso.
- **Gisely**: em **Aprovações**, a aba **Escalas** mostra o que chegou. O app tenta montar as linhas
  (data, culto, função e pessoa) pelo texto digitado; para PDF, toque em **Carregar o PDF** e depois em
  **Preencher as linhas pelo PDF** (funciona com PDF de texto; PDF que é foto/escaneado precisa preencher à mão).
  Confira, ajuste, e toque em **Aprovar e pôr nas Escalas**: as linhas entram na aba **Escalas** do app.
  **Não aprovar** pede um motivo e a escala fica como não aprovada para o líder. Depois de aprovada, dá para
  **Tirar das Escalas** em "Escalas já analisadas".
- O PDF fica guardado no próprio banco do Firebase (em pedaços), sem precisar do plano pago.
- **Para ativar**: as regras novas (`escalas_envios` e `escalas_app` em `firestore.rules`) precisam ser publicadas.
  Se a publicação automática estiver configurada, acontece sozinha quando isto entrar no ramo principal;
  senão, cole o conteúdo de `firestore.rules` em Firebase › Firestore Database › **Regras** › **Publicar**.
- Assim como os eventos, as escalas aprovadas aparecem no app (GitHub Pages), mas não entram sozinhas no
  painel do claude.ai.
