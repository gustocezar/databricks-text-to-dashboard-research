# Entrega de dashboards e integração com Microsoft Teams

Este guia compara as formas de apresentar o resultado e descreve o recorte implementado para o Teams. A regra central é preservar autenticação e permissões no acesso online; o HTML exportado é uma cópia offline, não uma sessão governada.

## 1. Opções de entrega

| Modalidade | Como a pessoa acessa | Atualização e governança | Quando escolher | Limites |
|---|---|---|---|---|
| **React + BFF local** | `http://localhost:<porta>` na própria máquina ou endereço de intranet | OAuth/OBO no BFF; consultas com a identidade Databricks | Desenvolvimento, demonstração controlada ou uso individual | Não é um link público; exige processo local e OAuth App |
| **React + BFF externo** | URL HTTPS da aplicação | Sessão autenticada, BFF e permissões Databricks | Compartilhar link, hospedar o bot do Teams e integrar outros canais | Exige hospedagem, HTTPS, gestão de segredos e store persistente para produção |
| **Databricks Apps + React** | URL oficial no workspace Databricks | Login e token encaminhado gerenciados pela plataforma; escopo `genie` | Menor configuração de identidade, inclusive avaliação no Free Edition | Exige Apps, permissões e deploy; o proxy autenticado não deve ser usado como webhook público do bot |
| **HTML interativo** | Arquivo `.html` baixado e aberto no navegador | Não atualiza nem reautentica; não pode ser revogado após cópia | Snapshot, apresentação offline e arquivo controlado | Contém os dados exportados; filtros não fazem novas consultas |
| **Teams Adaptive Card** | Mensagem do bot com resumo e botão | O link abre a modalidade autenticada escolhida | Entrada por texto no Teams sem duplicar a experiência analítica | Não executa HTML ou React arbitrário dentro da mensagem |
| **Teams Tab** | React incorporado em uma guia do Teams | Depende de SSO, BFF, manifesto e políticas de enquadramento | Experiência incorporada completa | Não implementado nesta fase; exige TeamsJS, domínios válidos, CSP e testes no tenant |
| **Databricks Apps em iframe** | Página externa ou superfície compatível que incorpora o app | Usuário precisa estar autenticado e autorizado; app deve estar ativo | Portal que já incorpora aplicativos Databricks | Não validado no Teams; cookies, autenticação e políticas de iframe precisam de aceite real |
| **AI/BI incorporado** | Dashboard AI/BI publicado e incorporado | Governança Databricks e regras de compartilhamento da plataforma | Quando o dashboard AI/BI já existente atende à necessidade | Pode exigir cookies de terceiros e configuração de superfícies permitidas; não é o React livre deste MVP |

### Recomendação sem retirar a escolha

O comando `npm run setup` apresenta **Apps, React+BFF e HTML em todos os casos**, mesmo quando um deles é recomendado. A detecção consulta somente:

- `databricks apps list`;
- `/api/2.0/genie/spaces?page_size=100`;
- `/api/2.0/sql/warehouses`.

A recomendação segue esta regra:

1. Apps com leitura confirmada → recomenda **Databricks Apps + React**.
2. Apps não confirmado, mas ao menos um Genie Space/Agent ou warehouse encontrado → recomenda **React+BFF**.
3. Nenhum desses recursos confirmado → recomenda **HTML/demonstração**.

Falha de leitura significa **não confirmado**, não “recurso inexistente”. Listar Apps não comprova permissão para criar ou atualizar um app. Criar recursos continua dependendo do resumo e da confirmação `CRIAR`. Permissões de account admin/OAuth são verificadas somente se o usuário escolher React+BFF e precisar criar o OAuth App.

## 2. Porta local sem conflito

Antes de abrir a página local, o servidor testa a porta solicitada. Se ela estiver ocupada:

- procura a próxima livre em uma faixa de até 20 tentativas;
- em desenvolvimento, também evita a porta HMR correspondente (`porta + 10000`);
- informa no terminal a porta e a URL realmente usadas;
- ajusta `APP_BASE_URL` quando ela for loopback e corresponder à porta original, preservando a proteção de origem das mutações;
- trata uma corrida de ocupação com mensagem `EADDRINUSE` compreensível.

Exemplo:

```bash
npm run dev -- --host 127.0.0.1 --port 7100
```

Se `7100` já estiver em uso, o servidor poderá escolher `7101`. Abra o endereço exibido no terminal, não o endereço antigo.

**OAuth:** trocar a porta não altera o cadastro do OAuth App. Se houver conexão real, cadastre também `http://localhost:<nova-porta>/api/auth/callback` antes do login ou libere a porta original. Para uma URL externa, o servidor não reescreve o domínio.

No **Databricks Apps**, a porta fornecida pela plataforma é preservada e nunca substituída pela busca local.

## 3. Teams — fluxo implementado nesta fase

```text
Usuário escreve no Teams
        ↓
Azure Bot / Teams → POST /api/messages no React+BFF externo
        ↓
Teams SDK valida a mensagem
        ↓
Adaptive Card com a pergunta + botão “Revisar e gerar dashboard”
        ↓
React+BFF externo OU Databricks Apps, conforme TEAMS_DASHBOARD_URL
        ↓
Login Databricks → pergunta preenchida → três modelos → escolha humana
        ↓
Dashboard React → opção de baixar HTML interativo
```

O cartão **não declara que o dashboard já foi gerado**. A pessoa revisa a pergunta, entra com sua identidade, escolhe o modelo e confirma a geração na interface. Se for necessário login no modo React+BFF, a pergunta fica temporariamente em `sessionStorage` no navegador para sobreviver ao redirect OAuth; não vai para o bot nem para um banco do Teams.

### O que está incluído

- `server/teams.ts`: integração com `@microsoft/teams.apps` e cartões com `@microsoft/teams.cards`.
- `POST /api/messages`: montado no mesmo Express do BFF somente quando as credenciais do Teams estão completas.
- `teams/manifest.template.json`, `teams/color.png` e `teams/outline.png`.
- `npm run teams:setup`: assistente que chama um CLI oficial instalado separadamente, abre login e pede `CRIAR` antes do registro.
- `npm run teams:package`: gera `teams/dist/text-to-dashboard.zip` com manifesto e ícones, sem segredos.
- Deep link `?question=...&source=teams`, validação de 3 a 4.000 caracteres e preservação da pergunta no login.

### O que não está incluído

- Geração automática de dados reais pelo bot sem abrir a interface.
- Upload do HTML como anexo do bot; o manifesto declara `supportsFiles: false`.
- Teams Tab, dialog React, SSO Teams↔Databricks ou incorporação validada do Apps.
- Registro real no tenant Microsoft, instalação no Teams ou teste de mensagem real.
- Armazenamento persistente de vínculo entre identidades Microsoft e Databricks.

## 4. Por que o bot fica no React+BFF externo

O `x-forwarded-access-token` do Databricks Apps chega somente às requisições web autenticadas encaminhadas pela plataforma. Esse token **não é enviado ao webhook do bot**. Além disso, a identidade Microsoft do remetente não é automaticamente uma identidade Databricks.

Por isso:

- o endpoint `/api/messages` deve ficar no BFF externo com HTTPS público;
- `TEAMS_DASHBOARD_URL` pode apontar para o próprio BFF **ou para um Databricks App**;
- não configure credenciais do Teams no modo Apps; o servidor rejeita essa combinação para evitar expor um webhook atrás do proxy errado;
- nunca use PAT ou service principal compartilhado para simular a identidade do usuário.

## 5. Configuração assistida do Teams

### Pré-requisitos

1. React+BFF externo acessível por HTTPS e configurado com OAuth Databricks.
2. Conta Microsoft 365 com permissão para registrar o agente e instalar apps personalizados; o administrador pode precisar habilitar sideloading.
3. CLI oficial `teams` instalado separadamente. O projeto não o fixa como dependência porque as versões avaliadas durante este incremento introduziram alertas de segurança no `npm audit`; o agente deve revisar a versão vigente e seus advisories antes de instalar, com confirmação do usuário.
4. Para teste local, um dev tunnel HTTPS apontando para o BFF. O endpoint registrado precisa mudar se a URL do tunnel mudar.

### Executar

```bash
cd app
npm run teams:setup
```

O assistente pede:

- origem HTTPS pública do BFF;
- URL que o cartão abrirá, podendo ser o BFF ou o Databricks App;
- login Microsoft no navegador;
- confirmação `CRIAR` com o endpoint exibido.

Ele chama o equivalente a:

```bash
teams login
teams app create \
  --endpoint https://SEU-DOMINIO/api/messages \
  --name text-to-dashboard \
  --env .env.teams
```

O CLI grava `CLIENT_ID`, `CLIENT_SECRET` e `TENANT_ID` em `app/.env.teams`. O assistente aplica permissão local `0600`, cria um `TEAMS_APP_ID` UUID em `.env` e gera o ZIP. `.env` e `.env.teams` são ignorados pelo Git. Nenhum segredo deve aparecer no terminal do assistente, no manifesto ou no chat.

Se o CLI oferecer instalação no Teams, a instalação e o consentimento continuam sendo uma escolha humana no navegador.

### Gerar o pacote novamente

Depois que `.env` e `.env.teams` existirem:

```bash
npm run teams:package
```

Também é possível usar variáveis de ambiente em vez dos arquivos:

```dotenv
APP_BASE_URL=https://bot-e-react.seu-dominio
TEAMS_APP_ID=uuid-proprio-do-manifesto
TEAMS_DASHBOARD_URL=https://seu-app.databricksapps.com
TEAMS_CLIENT_ID=uuid-do-registro-microsoft
TEAMS_CLIENT_SECRET=segredo-somente-no-servidor
TEAMS_TENANT_ID=uuid-do-tenant
```

As variantes `CLIENT_ID`, `CLIENT_SECRET` e `TENANT_ID` do arquivo `.env.teams` são aceitas; as variáveis prefixadas `TEAMS_` têm precedência. `TEAMS_ENV_FILE` pode indicar outro caminho local de configuração.

O manifesto usa a página inicial como website/privacidade/termos somente para o pacote de desenvolvimento. Antes de distribuição organizacional, substitua esses campos por páginas reais de privacidade e termos e revise nome/desenvolvedor.

## 6. Opções de retorno no Teams

### Cartão + link React+BFF

Melhor caminho para o primeiro aceite. O usuário abre o React externo, entra com Databricks e gera. Requer hospedagem externa, mas é o único caminho desta fase que também hospeda o webhook do bot.

### Cartão + link Databricks Apps

O bot continua externo; somente o destino `TEAMS_DASHBOARD_URL` muda para o App. O usuário abre a URL Databricks, autoriza `genie` e gera. Não implica que o Apps receba mensagens do bot.

### HTML no Teams

Não é incorporado como dashboard executável na mensagem. O usuário baixa o HTML depois de gerar na interface. Um fluxo futuro de envio de arquivo exigiria consentimento, escopos e integração OneDrive/SharePoint, além de política para a cópia de dados. Não foi habilitado nesta fase.

### React incorporado no Teams

Uma Teams Tab ou dialog pode carregar a experiência React. Isso exige manifesto com `staticTabs`/dialog, `validDomains`, TeamsJS, autenticação SSO/vínculo de identidade e revisão de CSP `frame-ancestors`. A CSP de produção atual usa `frameAncestors: ["'none'"]`; portanto, a aplicação **não está pronta para enquadramento** e essa proteção não deve ser removida sem uma implementação específica e testada.

### Databricks Apps incorporado no Teams

A documentação Databricks permite incorporação por iframe sob condições de autenticação, permissão e app ativo. Isso não comprova compatibilidade com o Teams. É necessário um teste real de cookies, login, CSP e superfícies permitidas antes de oferecer essa modalidade como incorporada.

## 7. Fase 2 — geração direta pelo bot

Para transformar “texto no Teams” em “dashboard real devolvido pelo bot”, sem abrir a interface, será necessário:

1. BFF externo persistente e HTTPS.
2. Vínculo seguro entre o usuário Teams e sua identidade Databricks.
3. OAuth Databricks por usuário, consentimento e refresh tokens protegidos no BFF.
4. Store persistente para sessões e vínculos; o `MemoryStore` atual não atende a esse desenho.
5. Autorização para gerar e armazenar o resultado, controle de expiração e revogação.
6. Link autenticado para React/Apps e política específica para qualquer HTML compartilhado.
7. Testes com duas identidades e permissões diferentes, logs sem segredos e revisão de segurança.

Não substituir esses requisitos por token de serviço compartilhado, PAT no manifesto ou dados incorporados em um cartão público.

## 8. Validação mínima do Teams

Antes de declarar a integração real pronta:

- [ ] Endpoint HTTPS alcança `/api/messages` e requisições sem JWT válido retornam 401.
- [ ] Registro e manifesto são aceitos no tenant de teste.
- [ ] Uma pergunta real no chat pessoal devolve o Adaptive Card.
- [ ] Menção em canal remove o nome do bot e preserva a pergunta.
- [ ] O botão abre a modalidade escolhida com o texto preenchido.
- [ ] O login Databricks conserva a pergunta.
- [ ] Três modelos aparecem e uma consulta controlada é concluída.
- [ ] O HTML baixado contém somente os dados autorizados.
- [ ] Uma segunda identidade não herda sessão, conversa ou dados da primeira.
- [ ] Teams Web, desktop e mobile têm comportamento registrado; Teams Tab/iframe não são prometidos sem aceite específico.

## 9. Referências oficiais

- Teams SDK — quickstart: https://learn.microsoft.com/en-us/microsoftteams/platform/teams-sdk/get-started/quickstart-build
- Teams SDK com servidor Express próprio: https://learn.microsoft.com/en-us/microsoftteams/platform/agents-in-teams/host-agent-server
- Adaptive Cards com Teams SDK: https://learn.microsoft.com/en-us/microsoftteams/platform/task-modules-and-cards/cards/build-with-teams-sdk
- Ações de cartões: https://learn.microsoft.com/en-us/microsoftteams/platform/task-modules-and-cards/cards/cards-actions
- Formatação e limites de texto/HTML: https://learn.microsoft.com/en-us/microsoftteams/platform/task-modules-and-cards/cards/cards-format
- Tabs e dialogs: https://learn.microsoft.com/en-us/microsoftteams/platform/task-modules-and-cards/what-are-task-modules
- Arquivos em bots: https://learn.microsoft.com/en-us/microsoftteams/platform/bots/how-to/bots-filesv4
- OAuth em bots Teams: https://learn.microsoft.com/en-us/microsoftteams/platform/bots/how-to/authentication/add-authentication
- Incorporação de Databricks Apps: https://docs.databricks.com/aws/en/dev-tools/databricks-apps/embed
- Headers do Databricks Apps: https://docs.databricks.com/aws/en/dev-tools/databricks-apps/http-headers
- AI/BI embedding: https://docs.databricks.com/aws/en/dashboards/share/embedding/
