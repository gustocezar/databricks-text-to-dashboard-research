# Configuração assistida com VS Code, Copilot ou agente de CLI

Este guia reduz a configuração a algumas informações e autorizações no navegador. O agente cuida dos comandos, da validação e do arquivo local de configuração.

## O que você precisa fornecer

1. **URL do workspace Databricks**, por exemplo `https://dbc-xxxx.cloud.databricks.com`.
2. **Account ID e account console**, somente se for necessário criar um novo OAuth App.
3. **Genie Agent existente** ou autorização para criar um novo.
4. Para criar um Genie Agent: **SQL warehouse** e tabelas no formato `catalogo.esquema.tabela`.
5. **Login e consentimento no navegador**, quando solicitados.
6. Digite **CRIAR** quando o assistente mostrar exatamente qual recurso será criado.

Você não precisa copiar access token, refresh token ou client secret para o chat.

## Permissões necessárias

A automação não contorna permissões do Databricks:

- Criar um OAuth App personalizado exige uma identidade com permissão de **administrador da conta**.
- Criar um Genie Agent exige Databricks SQL access, `CAN USE` em warehouse pro/serverless e `SELECT` nas tabelas usadas.
- Para reutilizar um Genie Agent, você precisa de acesso a ele.
- A habilitação de um OAuth App recém-criado pode levar até 30 minutos.

Se você não tiver essas permissões, o agente deve parar e indicar qual administrador precisa agir. Não use credenciais de outra pessoa.

## Caminho mais simples no VS Code

Abra a pasta do repositório no VS Code e envie este pedido ao Copilot Chat, em um modo que permita executar comandos:

```text
Leia AGENTS.md e docs/CONFIGURACAO-ASSISTIDA.md.

Configure este projeto no meu Databricks usando o assistente existente.
Verifique Node.js e Databricks CLI e instale apenas o que estiver faltando,
usando as fontes oficiais e pedindo minha confirmação antes da instalação.

Depois execute `cd app && npm run setup` e acompanhe o assistente.
Quando o navegador abrir, deixe que eu faça o login e o consentimento.
Não mostre tokens, client secret nem o conteúdo do .env no chat.
Não crie recursos na nuvem sem me mostrar o resumo e obter minha confirmação.
Ao final, execute os testes e me diga somente o resultado e o que ainda falta.
```

Durante o assistente:

1. O navegador abrirá para o login no workspace.
2. Você escolherá ou criará o Genie Agent.
3. Se necessário, o navegador abrirá novamente para o login de administrador da conta.
4. O OAuth App será criado depois da confirmação `CRIAR`.
5. O assistente gravará `app/.env` localmente, com permissão `0600`, e executará `npm ci` se você aceitar.

## Execução direta pelo terminal

Se preferir executar sem o Copilot:

```bash
cd app
npm run setup
```

Para ver apenas a ajuda:

```bash
npm run setup -- --help
```

O script não é silencioso nem invisível: ele apresenta escolhas e pede confirmação antes de criar recursos. Isso evita duplicações e alterações acidentais na conta.

## O que o assistente automatiza

- Verifica a presença do Databricks CLI.
- Cria os perfis locais `dtd-workspace` e `dtd-account`.
- Usa `databricks auth login`, que abre o navegador para OAuth do usuário.
- Obtém o token do CLI em memória, sem imprimi-lo.
- Lista Genie Agents e warehouses disponíveis à sua identidade.
- Reutiliza um Genie Agent ou cria um novo pela API oficial.
- Confirma que o Agent criado responde pela API usada no aplicativo.
- Cria um OAuth App confidencial com redirect e escopos mínimos do projeto.
- Gera um `SESSION_SECRET` aleatório, caso ainda não exista.
- Preserva outras configurações do `.env` e impede que o arquivo seja versionado.
- Instala dependências com `npm ci`, mediante confirmação.

## Depois da configuração

Peça ao agente:

```text
Inicie o aplicativo em http://localhost:7100, sem deixar processos duplicados.
Eu farei o login no navegador. Depois execute os testes e valide uma pergunta simples.
Não exponha segredos nem altere permissões sem me consultar.
```

Ou execute:

```bash
cd app
npm run dev -- --host 127.0.0.1 --port 7100
```

Abra `http://localhost:7100` e selecione **Entrar com Databricks**.

## Validação mínima com dados reais

O assistente configura, mas não comprova sozinho que tudo está correto. Faça esta sequência:

1. Entre com Databricks pela interface.
2. Faça uma pergunta simples sobre uma tabela conhecida.
3. Confira título, SQL, números e tabela.
4. Faça uma pergunta de continuação.
5. Baixe o HTML e confirme que ele contém somente os dados esperados.
6. Teste uma segunda identidade com permissões diferentes, com apoio do administrador.
7. Teste comportamento para acesso negado, resultado vazio e timeout.

Não marque a integração como validada antes dessas evidências.

## Se algo falhar

### Databricks CLI não encontrado

Peça ao agente para instalar a versão oficial atual. Depois confirme:

```bash
databricks --version
```

### Falha de permissão ao criar OAuth App

Use uma identidade de administrador da conta ou peça que o administrador execute somente essa etapa. O client secret aparece apenas uma vez; o assistente existente foi desenhado para gravá-lo diretamente no `.env`.

### Nenhum Genie Agent ou warehouse aparece

A identidade usada pode não ter acesso. Entre com a conta correta ou solicite as permissões. Para criar um Agent, informe um warehouse pro/serverless e ao menos uma tabela UC acessível.

### Agent criado, mas a verificação falha

O assistente verifica se o ID responde em `/api/2.0/genie/spaces/{id}`, rota usada pelo MVP. Não contorne essa verificação. Entregue o erro ao agente para revisar compatibilidade e propagação antes de usar o aplicativo.

### OAuth falha logo após a criação

Aguarde a propagação de até 30 minutos. Verifique também se o redirect é exatamente:

```text
http://localhost:7100/api/auth/callback
```

Se `APP_BASE_URL` tiver sido alterado, o redirect cadastrado precisa corresponder a ele.

### Precisa refazer a configuração

Execute `npm run setup` novamente. O assistente mostra os valores não sensíveis existentes e pergunta se deve reutilizá-los. Ele não exibe o segredo atual.

## Segurança

- `app/.env` é ignorado pelo Git e recebe permissão local `0600`.
- Não envie o `.env` para Copilot Chat, issues, commits ou capturas de tela.
- Não execute `databricks auth token` manualmente no chat; o assistente usa a saída somente em memória.
- Não troque OAuth/OBO por service principal compartilhado apenas para simplificar o setup.
- Não apague OAuth Apps, Genie Agents ou outros recursos por meio do agente sem uma solicitação separada e explícita.
- O HTML exportado continua sendo uma cópia dos dados; compartilhe somente com pessoas autorizadas.

## Referências oficiais

- Login do Databricks CLI: https://docs.databricks.com/aws/en/dev-tools/cli/tutorial
- Referência de autenticação: https://docs.databricks.com/aws/en/dev-tools/cli/reference/auth-commands
- OAuth personalizado pelo CLI: https://docs.databricks.com/aws/en/integrations/enable-disable-oauth
- Comandos de Custom App Integration: https://docs.databricks.com/aws/en/dev-tools/cli/reference/account-custom-app-integration-commands
- Genie Agents API: https://docs.databricks.com/aws/en/genie-agents/manage-using-api
- Genie Conversation API: https://docs.databricks.com/api/genie/v1/conversation
- Requisitos do Genie Agent: https://docs.databricks.com/aws/en/genie-agents/set-up
