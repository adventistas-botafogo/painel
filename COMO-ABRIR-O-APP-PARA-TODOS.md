# Como abrir o app para todos os membros

O app passou a ter três níveis:

| Quem | O que vê |
|---|---|
| **Membro** (qualquer pessoa, sem login) | Agenda oficial, Instagram, YouTube, grupo de Informativos, WhatsApp da igreja, site e "É líder?" |
| **Líder** (cadastro aprovado em Meu perfil) | Tudo do membro + programação, escalas, eventos, agenda, equipes, enviar escala, cadastrar evento |
| **Gisely** (conta em `admins/` no Firebase) | Tudo + Controle da Gisely (Atenção, Recados, Aprovações) |

Os dados da liderança **não ficam mais no site público**. Eles ficam no repositório privado
`adventistas-botafogo/painel-dados` e vão para o Firebase, que só entrega para quem tem permissão.

Faça os passos **nesta ordem**. Só divulgue o link para os membros depois do passo 5.

---

## 1. Chave do Firebase no repositório privado (dados da liderança)

1. Abra <https://console.firebase.google.com> › projeto **painel-botafogo** › ⚙ (engrenagem) › **Configurações do projeto** › aba **Contas de serviço**.
2. Clique em **Gerar nova chave privada** › **Gerar chave**. Baixa um arquivo `.json`.
3. Abra <https://github.com/adventistas-botafogo/painel-dados/settings/secrets/actions> › **New repository secret**.
   - Name: `FIREBASE_SERVICE_ACCOUNT`
   - Secret: abra o arquivo `.json` no bloco de notas, copie **tudo** e cole aqui. › **Add secret**.
4. Abra <https://github.com/adventistas-botafogo/painel-dados/actions> › **Publicar dados** › **Run workflow** › **Run workflow**.
   Em 1 minuto deve aparecer ✓ verde.
5. Se o repositório público `painel` ainda **não** tem esse mesmo segredo (é ele que publica as regras do Firebase),
   cadastre também em <https://github.com/adventistas-botafogo/painel/settings/secrets/actions> com o mesmo nome e conteúdo.
6. Apague o arquivo `.json` do computador (ele funciona como uma senha).

## 2. Agenda oficial (boletim ilustrado)

A Agenda oficial agora é um boletim ilustrado montado a partir do arquivo `agenda-oficial/boletim.json`
(textos e datas) e das imagens em `agenda-oficial/img/`. Ela não baixa mais o Google Slides "Anúncios".
Quando o slide "Boletim do aplicativo" mudar, é só pedir ao Claude para atualizar o boletim.

- Eventos saem sozinhos no fim do dia em que acontecem; os demais avisos saem na data do campo `ate`.
- O PDF ("Abrir em PDF") é gerado pelo robô a partir de `agenda-oficial/imprimir.html`, com o mesmo conteúdo.
- O segredo `AGENDA_OFICIAL_ID` não é mais usado e pode ser apagado em
  <https://github.com/adventistas-botafogo/painel/settings/secrets/actions>.

## 3. Trocar a forma de publicar o site

1. Abra <https://github.com/adventistas-botafogo/painel/settings/pages>.
2. Em **Build and deployment › Source**, escolha **GitHub Actions**.

(O site que está no ar continua no ar até o passo 4.)

## 4. Publicar a nova versão

Aprovar e juntar (merge) o pull request com as mudanças. O GitHub então:
- publica as novas regras do Firebase (dados da liderança só para aprovados);
- publica o site novo, já com a Agenda oficial.

Depois disso, o PDF da Agenda oficial é refeito sozinho **todo dia às 6h17 e às 18h17** (para tirar os eventos que já passaram).
Para atualizar na hora: <https://github.com/adventistas-botafogo/painel/actions> › **Publicar site** › **Run workflow**.

## 5. Conferir

- Abra o app num celular sem login: só devem aparecer os canais oficiais, a Agenda oficial e "É líder?".
- Entre com a sua conta: aparece tudo, inclusive o Controle da Gisely.
- Peça para um líder aprovado abrir: aparece a área da liderança, sem o Controle da Gisely.

---

## Endereço mais bonito: app.adventistasbotafogo.org.br (opcional)

Faça **antes** de divulgar o link para os membros. Depois que o endereço muda, quem já tinha instalado o app
pelo endereço antigo é levado para o novo, mas precisa instalar o ícone de novo e entrar na conta de novo.

### Parte do responsável pelo site (no painel onde o domínio adventistasbotafogo.org.br é administrado)

O domínio pode estar no **Registro.br**, na empresa de hospedagem do site ou no **Cloudflare**.
Procure a área **DNS** ou **Zona DNS** e crie um registro novo:

| Campo | Valor |
|---|---|
| Tipo | `CNAME` |
| Nome (ou Host) | `app` |
| Valor (ou Destino / Aponta para) | `adventistas-botafogo.github.io` |
| TTL | o padrão |

- Não coloque `/painel` no valor. É só `adventistas-botafogo.github.io`.
- No Cloudflare: deixe a nuvem **cinza** ("Somente DNS"), não laranja.
- Não mexa nos registros que já existem: o site atual continua funcionando normalmente.

### Parte da Gisely (no GitHub), depois que o registro acima foi criado

1. <https://github.com/adventistas-botafogo/painel/settings/pages> › **Custom domain** › digite `app.adventistasbotafogo.org.br` › **Save**.
2. Espere aparecer "DNS check successful" (pode levar de alguns minutos a algumas horas).
3. Marque **Enforce HTTPS** (a opção libera quando o certificado fica pronto).

### Parte da Gisely (no Firebase), para o login dos líderes funcionar no endereço novo

1. Firebase › **Authentication** › **Configurações** › **Domínios autorizados** › **Adicionar domínio**.
2. Digite `app.adventistasbotafogo.org.br` › **Adicionar**.

### Proteção extra (recomendado)

Para ninguém mais conseguir usar o endereço `app.` no GitHub:
GitHub › organização **adventistas-botafogo** › **Settings** › **Pages** › **Add a domain** › `adventistasbotafogo.org.br`.
(Se o domínio já estava verificado na conta pessoal da Gisely, remova de lá: domínio verificado numa conta só pode ser usado pelos repositórios dessa conta.)
O GitHub mostra um registro **TXT** para o responsável pelo site criar no mesmo painel de DNS. Depois, **Verify**.
