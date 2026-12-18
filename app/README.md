# Databricks Text to Dashboard — MVP React

Aplicativo local que transforma um pedido em texto livre em uma experiência de análise com escolha visual:

1. o usuário descreve a pergunta;
2. o aplicativo recomenda três modelos de relatório;
3. o usuário escolhe o formato;
4. o BFF consulta o Genie com a identidade Databricks do usuário, ou gera dados sintéticos no modo demonstração;
5. a interface apresenta KPIs, gráficos, leitura do resultado, tabela, SQL e perguntas de continuação;
6. o usuário pode baixar um HTML autônomo com gráficos, filtros e pesquisa na tabela.

Para o passo a passo sem jargões, consulte o [playbook do usuário](../docs/PLAYBOOK-USUARIO.md). Para reconstruir ou revisar a implementação, consulte a [especificação técnica completa](../docs/ESPECIFICACAO-RECONSTRUCAO.md). As modalidades de acesso, o fluxo e a configuração do Microsoft Teams estão em [Entrega e Teams](../docs/ENTREGA-E-TEAMS.md).

> **Estado atual — v0.2.0, MVP controlado:** o build foi publicado no Databricks Apps e as quatro perguntas reais foram repetidas com uma identidade, no Genie Space `Bakehouse Sales Starter Space` e nas tabelas `samples.bakehouse`. AF-01 a AF-04 foram confirmados como corrigidos nesses casos: IDs ficam fora das medidas/KPIs, rankings são ordenados, KPIs aditivos mostram a soma do recorte e o resultado trimestral de período único usa barras por produto. O HTML real baixado abriu automaticamente no Chrome e passou em pesquisa, filtro e verificação de ausência de rede. A aprovação continua limitada a um workspace, uma identidade e quatro perguntas; segunda identidade, permissões diferentes, calendário fiscal e erros reais continuam pendentes antes de uso empresarial amplo. Não trate os dados da demonstração como dados empresariais.

## Importar Power BI — laboratório publicado no Databricks Apps

A opção **Importar Power BI** na tela inicial analisa um arquivo ou uma pasta com vários PBIX/PBIT/PBIP e gera uma baseline estrutural para orientar reconstrução e homologação. Ela é independente do fluxo Genie e não herda o aceite real da v0.2.0.

- **PBIX:** recupera `Report/Layout` quando legível; o `DataModel` binário é identificado, mas não decodificado.
- **PBIT:** lê PBIR e `DataModelSchema` quando presentes.
- **PBIP:** aceita ZIP ou seleção da pasta; somente definições `.Report`/`.SemanticModel` compatíveis entram no pacote em memória.
- **Lote:** até 12 relatórios/projetos, 6.000 arquivos e 300 MB por seleção. Versões são agrupadas por nome sem apagar diferenças de baseline; falhas são isoladas por item.
- **Assessment:** cada relatório recebe `PowerBIMigrationAssessment`, ID de baseline e fingerprint SHA-256 de relatório+modelo. Métricas incluem páginas, visuais, tabelas, colunas, joins, indicadores, big numbers, filtros, regras, RLS, partições e linhagem.
- **Homologação:** a matriz compara estrutura, descrições, modelo, governança e evidências de valores com estados `passed`, `divergent`, `pending` e `not-applicable`.
- **Ciclos de correção:** divergências estruturais disparam até três tentativas de reconstrução a partir da baseline. Divergências numéricas recebem diagnóstico de provável filtro/join/escala/agregação e exigem reexecução do destino mais nova evidência; números nunca são sobrescritos para simular acerto.
- **Evidências:** o usuário baixa um JSON com os indicadores, preenche valores Power BI/destino no mesmo contexto e importa o arquivo. A cobertura e as tolerâncias absoluta/relativa são validadas automaticamente.
- **Destinos:** sete rotas comparadas — manter Power BI sobre Databricks SQL, AI/BI, AI/BI publicado/incorporado, React, HTML, Genie/ontologia e transição híbrida. Somente a prévia React, o blueprint HTML e os JSONs estruturais/de homologação já são gerados; as demais saídas são planos.
- **Link Power BI:** a rota valida o endereço, mas retorna `501 POWERBI_ONLINE_NOT_CONFIGURED` até OAuth Microsoft e consentimento serem implementados. Não há simulação de acesso.

O arquivo é processado em memória, sem persistência, com sessão e mesma origem. Limites individuais: 100 MB, 6.000 entradas, 12 MB por definição e 48 MB no total selecionado; rate limit de 24 importações por IP a cada 5 minutos. Dados embutidos e `DataModel` não são descompactados. O parser TMDL é usado somente para leitura; serializers não fazem parte do projeto.

**Validação local concluída:** 74 testes, lint, build e `npm audit` aprovados; fixtures PBIT/PBIP navegados, downloads JSON/HTML inspecionados e viewports de 1440 a 375 px sem overflow horizontal. O aceite do assessment cobriu divergência 100 × 50, diagnóstico, reconciliação em três tentativas, matriz baixada, lote com versões e pasta PBIP sem falhas. Detalhes nas seções 11 e 12 de `docs/ACEITE-FUNCIONAL-GOVERNANCA.md`.

**Verificação no Databricks Apps em 17/12/2026:** o incremento foi publicado no app existente, com configuração e recursos preservados. O PBIT público gerou baseline `5b1633268bcb97b8`, o inventário estrutural esperado e estado inicial **Aguardando evidências**. Uma evidência sintética produziu **Escopo homologado**, validando o motor publicado, não números reais. O lote PBIT + PBIP gerou duas baselines e zero falhas. Detalhes e limites na seção 13 do aceite.

**Não é um conversor completo:** a prévia e o blueprint têm `containsData=false`, não avaliam DAX/Power Query, não conectam datasets e não migram RLS/OLS. A reconciliação numérica é executada sobre evidências fornecidas; a aquisição autônoma desses valores via Power BI online ou DataModel binário ainda não existe. Publicação AI/BI, tradução DAX→SQL e interações avançadas são etapas futuras. Consulte [Power BI → Databricks](../docs/POWERBI-PARA-DATABRICKS.md) para projetos reutilizáveis, matriz e referências.

## Perguntas iniciais configuráveis

A tela inicial apresenta atalhos para quem ainda não sabe o que perguntar. O clique somente preenche o campo; nenhuma consulta é executada antes de o usuário revisar o texto e escolher o modelo. Sem configuração específica, são usadas quatro sugestões genéricas.

Para adaptar as sugestões ao Genie Space, defina `DATABRICKS_STARTER_QUESTIONS` com um JSON contendo de três a cinco perguntas. No bundle do Apps, use a variável `starter_questions`; o padrão `[]` mantém as sugestões genéricas. Valores inválidos, duplicados ou fora dos limites são descartados pelo BFF, e a sessão recebe somente a lista pública de perguntas.

## Personalização da marca

Selecione **Personalizar marca** no cabeçalho para enviar um logo PNG, JPEG ou WebP de até 2 MB, informar o nome da empresa, definir quatro cores da interface, escolher seis cores dos gráficos e registrar diretrizes da marca. O logo é validado e incorporado como data URL; SVG e URLs externas não são aceitos.

A personalização manual fica em `localStorage` e vale somente para o navegador utilizado. O botão **Restaurar padrão** recupera a marca configurada no deploy. As regras são exibidas como texto junto ao resultado; não alteram dados, SQL ou permissões.

O React e o HTML interativo usam a mesma marca. O download incorpora logo, cores e diretrizes, mantém a CSP com `img-src data:` e não busca recursos externos. Revise o contraste das cores escolhidas antes de compartilhar.

Para definir uma marca padrão para todos os usuários de um deploy, configure `BRAND_CONFIG` com JSON público contendo `organization`, `colors` e `guidelines`, além de `logoDataUrl` opcional. No bundle, use a variável `brand_config`. Não inclua segredos ou informações confidenciais nessa configuração. Uma personalização manual salva no navegador tem precedência sobre o padrão.

## Modelos visuais

- **Visão executiva:** linha, barras e rosca.
- **Performance comercial:** funil, barras horizontais e dispersão.
- **Operação em tempo real:** área, gauge e heatmap.
- **Explorador analítico:** heatmap de coortes, boxplot e treemap.
- **Relatório financeiro:** waterfall, linha comparativa e rosca.
- **Qualidade & governança:** radar, barras e combinação barras + linha.

## Normalização de KPIs e gráficos na v0.2.0

A apresentação de resultados Genie segue regras determinísticas e testadas:

- colunas de ID e de ranking são preservadas na tabela, mas não entram em `yFields` ou KPIs;
- pedidos com “maior”, “maiores”, “top” ou “ranking” são ordenados pela primeira medida válida;
- medidas aditivas recebem KPI de **soma das linhas retornadas**, com a quantidade de linhas; margens, taxas, médias e outras medidas não aditivas mostram **primeira linha** e um aviso de valor não agregado;
- múltiplas dimensões textuais formam um rótulo composto, como `first_name · last_name`;
- ano e trimestre formam um período como `Q2/2024`; com vários períodos, `seriesField` separa produtos/regiões; com um único período, o gráfico usa barras por categoria;
- `chart.note` explica decisões como o fallback para período único no React e no HTML.

Essas regras melhoram legibilidade, não substituem revisão do SQL, do calendário fiscal nem da semântica das medidas. As correções foram validadas localmente com mocks e dados sintéticos e confirmadas novamente no Apps com as quatro perguntas Bakehouse e uma identidade.

## Exportar HTML interativo

Depois de gerar qualquer dashboard, selecione **Baixar HTML interativo**. O download produz um arquivo `.html` autocontido com:

- os dados agregados disponíveis no `DashboardSpec`;
- o runtime ECharts controlado e sua licença Apache 2.0;
- KPIs, gráficos, narrativa, tabela, SQL e perguntas sugeridas;
- um filtro de categoria por gráfico e pesquisa em todas as colunas da tabela;
- layout responsivo para desktop e celular.

O arquivo abre diretamente no navegador e não depende do aplicativo, de CDN ou de chamadas ao Databricks. Uma CSP incorporada bloqueia rede, objetos, formulários e recursos externos. Os dados são serializados com escape contra fechamento de tags e o conteúdo textual é inserido no DOM com `textContent`.

**O HTML é um snapshot copiável:** filtros não executam novas consultas, números não são atualizados e permissões não podem ser revogadas depois do download. Compartilhe o arquivo somente com destinatários autorizados. Para dados vivos e governança contínua, use a experiência React autenticada.

O runtime offline é gerado automaticamente antes de `npm run dev` e `npm run build`. O endpoint que o fornece exige uma sessão autenticada; tokens Databricks não fazem parte do HTML.

## Arquitetura

```text
Navegador — React + ECharts
    |
    | cookie de sessão HttpOnly; sem tokens Databricks
    v
BFF local — Node.js + Express
    |- OAuth 2.0 + PKCE, state, nonce e refresh token no servidor
    |- sessão, proteção de origem, rate limit e validação de entradas
    |- allowlist de modelos e de componentes visuais
    |- normalização e limite de linhas do resultado
    |
    v
Databricks Genie API — access token do usuário (OAuth/OBO)
    |
    v
Genie Space + SQL warehouse + permissões Unity Catalog
```

O navegador nunca recebe access token, refresh token ou client secret. Links externos assinados retornados pela API não são repassados ao front-end. O front-end não executa JavaScript nem opções arbitrárias de gráfico vindas do Genie: o BFF produz um `DashboardSpec` validado e o React escolhe somente componentes permitidos.

No **Databricks Apps**, a plataforma substitui o fluxo OAuth local: autentica o usuário e envia `x-forwarded-access-token` ao BFF em cada requisição. `server/apps-auth.ts` usa esse token somente em memória e somente quando o modo Apps está ativo. A sessão guarda no máximo o contexto das conversas, nunca o token encaminhado. O manifesto solicita apenas o escopo de usuário `genie`.

## Executar a demonstração

Requisito: Node.js 22.12 ou superior.

```bash
cd app
npm install
cp .env.example .env
npm run dev
```

Abra `http://localhost:7100` e selecione **Explorar demonstração**. Nenhuma consulta externa é feita nesse modo. Em desenvolvimento, a demonstração fica disponível por padrão; defina `DEMO_MODE=false` para desativá-la.

O comando de desenvolvimento aceita os argumentos do Vite:

```bash
npm run dev -- --host 127.0.0.1 --port 7101
```

Se a porta solicitada estiver ocupada, o servidor procura até 20 portas e também evita conflito com a porta HMR (`porta + 10000`). A URL real aparece no terminal. Para uma `APP_BASE_URL` loopback correspondente à porta original, a origem é ajustada automaticamente para preservar o `sameOriginGuard`. No Databricks Apps, a porta da plataforma nunca é trocada.

**Login OAuth:** uma porta nova exige também o redirect `http://localhost:<nova-porta>/api/auth/callback` no OAuth App; a seleção automática não altera o cadastro no Databricks.

## Escolha assistida da modalidade

Use o assistente guiado quando quiser comparar as possibilidades:

```bash
cd app
npm run setup
```

Depois do login no workspace, ele faz consultas somente de leitura a `databricks apps list`, Genie Spaces/Agents e SQL warehouses. Se o Apps responder, recomenda **Databricks Apps + React**. Sem Apps confirmado, mas com recursos de dados encontrados, recomenda **React + BFF local/externo**; sem esses recursos, recomenda **HTML/demonstração**. A detecção não bloqueia a escolha: o menu sempre apresenta as três modalidades.

“Recurso listado” não significa “permissão de criação”. Falha de leitura aparece como **não confirmado**, não como prova de indisponibilidade. OAuth/account admin só é verificado no modo local quando necessário.

Comandos diretos, sem o menu:

- `npm run setup:apps`: Databricks Apps/Free Edition.
- `npm run setup:local`: React+BFF com OAuth personalizado.
- `npm run setup:html`: somente demonstração/exportação HTML, sem login ou deploy.

O HTML com dados reais é gerado depois de uma consulta por Apps ou React+BFF. Sozinho, o modo HTML usa dados sintéticos e produz snapshots offline, sem autenticação ou atualização.

## Microsoft Teams — Genie oficial ou bot customizado

Para perguntas e respostas governadas sem escolha de layout, avalie primeiro o **Databricks Genie app oficial no Microsoft Teams**, instalado pelo marketplace Microsoft. Ele usa OBO, aplica permissões do usuário, responde com fontes/follow-ups e apresenta visualizações como imagem. Não entrega nossa biblioteca de modelos, React customizado ou HTML interativo. A instalação e o aceite no tenant ainda não foram executados por este projeto.

Quando o requisito incluir nossos layouts e formatos, a primeira fase do bot customizado permite escrever a pergunta no Teams e receber um Adaptive Card com o botão **Revisar e gerar dashboard**. O link abre o React+BFF externo ou o Databricks Apps configurado, conserva a pergunta durante o login e retoma o fluxo normal de escolha visual. Depois da geração, o usuário pode baixar o HTML interativo.

O bot não gera dados reais silenciosamente, não recebe o token encaminhado pelo Apps e não executa HTML/React dentro da mensagem. O endpoint `/api/messages` fica no BFF externo e usa o Teams SDK oficial para autenticar as atividades. Teams Tab, geração direta pelo bot, anexo HTML e iframe validado no Teams ficam para fases posteriores.

```bash
npm run teams:setup    # requer CLI teams separado, HTTPS público e confirmação CRIAR
npm run teams:package  # gera teams/dist/text-to-dashboard.zip sem segredos
```

O CLI da Microsoft não é instalado como dependência deste projeto: as versões avaliadas introduziram alertas no `npm audit`. O agente deve verificar a versão oficial vigente antes de instalá-lo separadamente. O registro real no tenant e a mensagem real ainda não foram validados.

Consulte [Entrega e Teams](../docs/ENTREGA-E-TEAMS.md) para arquitetura, permissões, limites e aceite.

## Databricks Apps e Free Edition

Este é o caminho recomendado para simular no Free Edition sem account console:

```bash
cd app
npm run setup:apps
```

O assistente abre o navegador para login no workspace, permite escolher ou criar o Genie Agent e apresenta o resumo do app. O deploy só começa depois da confirmação `CRIAR`. O arquivo `databricks.yml`, em `resources.apps.config`, configura o comando de inicialização, as variáveis, o Genie Space e a autorização de usuário com escopo `genie`.

Esse caminho não pede account ID, não chama APIs de conta e não cria OAuth App ou client secret próprio. Ao final, o assistente mostra a URL do Databricks App; o usuário abre a URL e autoriza `genie`. A v0.2.0 foi implantada e as quatro perguntas reais foram repetidas com uma identidade; AF-01 a AF-04 foram aprovados nesses casos e o HTML real passou no Chrome offline. As dependências exigidas no build e no start estão em `dependencies`, conforme a documentação do Apps, para também funcionar quando o ambiente omitir `devDependencies`.

Siga o [roteiro de simulação no Free Edition](../docs/SIMULACAO-FREE-EDITION.md).

## Configuração local assistida com agente

Para que VS Code, Copilot ou um agente de CLI preparem o modo local com OAuth personalizado, utilize:

```bash
npm run setup:local
```

O assistente abre o navegador para os logins OAuth, lista Genie Agents e warehouses, permite criar os recursos após confirmação `CRIAR` e grava o client secret diretamente em `.env`, sem exibi-lo no terminal. O arquivo recebe permissão local `0600` e continua fora do Git.

Siga a [configuração assistida](../docs/CONFIGURACAO-ASSISTIDA.md). As instruções para agentes estão em `../AGENTS.md` e `../.github/copilot-instructions.md`. Criar OAuth App exige administrador da conta; criar Genie Agent exige acesso ao warehouse e às tabelas. O assistente foi testado localmente, mas a criação e a conexão reais ainda precisam ser validadas no workspace.

## Conectar manualmente um workspace Databricks

### 1. Preparar o Genie

Crie ou escolha um Genie Space com as tabelas e instruções adequadas às perguntas esperadas. O administrador deve configurar o SQL warehouse pro/serverless do Space/Agent. O usuário que fará login precisa ter:

- acesso ao workspace e permissão para consultar o Genie Space/Agent;
- acesso ao warehouse configurado pelo administrador, conforme exigido pelo workspace;
- permissões de leitura necessárias nos objetos do Unity Catalog, como `USE CATALOG`, `USE SCHEMA` e `SELECT`, conforme o caso.

O BFF usa o token do usuário autenticado nas chamadas ao Genie. Assim, a arquitetura foi desenhada para preservar as permissões da identidade, em vez de centralizar os dados em um service principal. Isso ainda precisa ser verificado no workspace real, inclusive com duas identidades e permissões diferentes.

### 2. Cadastrar o OAuth App

Cadastre um aplicativo OAuth confidencial para o workspace, com client ID e client secret, seguindo a documentação Databricks vigente. Pela interface, utilize **Account console → Settings → App connections**. O client secret é exibido apenas uma vez, e a habilitação de um aplicativo personalizado pode levar até 30 minutos. Configure exatamente este redirect URI para execução local:

```text
http://localhost:7100/api/auth/callback
```

Se `APP_BASE_URL` mudar, atualize também o redirect URI no cadastro do aplicativo. O fluxo implementado usa Authorization Code + PKCE, `state`, `nonce` e os escopos padrão `genie offline_access openid email profile`.

### 3. Configurar o ambiente

Edite o arquivo `.env`, que é ignorado pelo Git:

```dotenv
APP_BASE_URL=http://localhost:7100
PORT=7100
SESSION_SECRET=gere-um-segredo-aleatorio-longo
DEMO_MODE=true

DATABRICKS_HOST=https://seu-workspace.cloud.databricks.com
DATABRICKS_CLIENT_ID=seu-client-id
DATABRICKS_CLIENT_SECRET=seu-client-secret
DATABRICKS_GENIE_SPACE_ID=seu-genie-space-id
DATABRICKS_OAUTH_SCOPES="genie offline_access openid email profile"
```

`DATABRICKS_HOST` deve usar HTTPS e não incluir caminho adicional. O botão **Entrar com Databricks** só é habilitado quando host, client ID, client secret e Genie Space ID estão presentes. Não envie o arquivo `.env` nem credenciais para o GitHub.

Reinicie o servidor depois de alterar o ambiente e teste primeiro uma pergunta simples, com um usuário de acesso controlado.

## Build e execução em produção

```bash
npm run build
APP_BASE_URL=https://seu-dominio \
SESSION_SECRET='um-segredo-forte' \
DEMO_MODE=false \
npm start
```

Em produção:

- a demonstração é desativada automaticamente;
- `SESSION_SECRET` é obrigatório fora do Databricks Apps; no Apps, um segredo aleatório é gerado se a variável não existir;
- o cookie de sessão usa `Secure`, portanto a aplicação deve ser servida por HTTPS;
- configure `TRUST_PROXY=true` somente atrás de um proxy confiável;
- o Express serve o conteúdo de `dist/` e as rotas da API no mesmo processo.

Este build contém um servidor de aplicação; não é um site estático e não deve ser publicado como apenas `dist/`.

## Scripts e verificações

```bash
npm test                    # 74 testes: sessão, segurança, Genie, Teams, apresentação e Power BI
npm run lint                # análise estática
npm run build               # TypeScript + bundle de produção
npm run test:offline:chrome # abertura, gráficos, filtro, pesquisa e rede do HTML
npm audit                   # vulnerabilidades conhecidas das dependências
```

O teste de Chrome requer o navegador em `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` ou `CHROME_BIN` com outro executável. Ele usa dados sintéticos, gera `artifacts/dashboard-offline-v020.html` e uma captura PNG, e encerra o navegador ao terminar. A pasta `artifacts/` fica fora do Git.

## Limitações conhecidas

- O laboratório Power BI foi publicado e verificado no Apps com uma identidade e fixtures públicos, mas continua estrutural: não houve PBIX real do usuário, OAuth Microsoft, aquisição autônoma de valores, conversão DAX, conexão de dados ou publicação AI/BI. PBIX binário, RLS/OLS e interações avançadas têm cobertura explícita e exigem adaptadores/aceite próprios.
- A integração OAuth/Genie e a autorização por usuário no Databricks Apps foram exercitadas em um deploy com quatro perguntas reais e uma identidade, mas a cobertura não inclui segunda identidade, permissões negadas ou todos os formatos/erros do workspace.
- A v0.2.0 foi publicada no Databricks Apps e revalidada com as quatro perguntas reais e uma identidade; outras identidades, permissões e formatos/erros permanecem fora dessa cobertura.
- As sessões usam o `MemoryStore` do Express. Isso é adequado ao MVP local, mas não a múltiplas réplicas ou reinícios sem perda de sessão; produção distribuída exige um armazenamento externo e protegido.
- Resultados inline são limitados a 200 linhas por padrão, com teto de 1.000. O frontend mostra no máximo 12 linhas na tabela, embora os gráficos usem o conjunto normalizado recebido.
- Resultados disponibilizados pelo Databricks apenas por links externos assinados não são incorporados ao dashboard nesta versão.
- O tempo máximo de espera do Genie é 90 segundos por padrão, configurável até 180 segundos.
- Ainda não há exportação PDF, compartilhamento persistente ou histórico em banco. O Databricks Apps foi implantado e exercitado na v0.2.0; outros workspaces exigem novo aceite controlado.
- O HTML exportado é um snapshot offline: não atualiza dados, não reautentica o destinatário e não permite revogação após o download. A narrativa real apresentou marcadores Markdown `**` como texto; essa limitação cosmética está registrada para correção futura.
- O bundle dos gráficos é carregado sob demanda e permanece relativamente grande devido ao ECharts; o build informa um aviso de chunk acima de 500 kB.
- Recomendações de modelos usam regras locais por palavras-chave. A interpretação dos dados e o SQL vêm do Genie somente na conexão real.
- A troca automática de porta ajusta a origem local, mas não atualiza o redirect cadastrado no OAuth App.
- O Teams está na fase de cartão + link autenticado. Registro no tenant, mensagem real, geração direta pelo bot, anexo HTML, Teams Tab e incorporação de Apps não foram validados/implementados conforme o guia específico.

## Estrutura principal

```text
src/                 Interface React, gráficos e runtime offline
server/              BFF, OAuth local, autorização Apps, Genie, sessões e testes
scripts/             Build do runtime HTML e assistentes de configuração/deploy/Teams
teams/               Manifesto, ícones e pacote gerado do bot (fase cartão + link)
databricks.yml       Bundle, comando, variáveis, escopo genie e Genie Space
shared/dashboard.ts  Contratos, modelos e recomendações
shared/powerbi.ts    Contrato PowerBIReportSpec, assessment e cobertura
shared/powerbi-validation.ts Evidências, matriz e ciclos de homologação
shared/powerbi-batch.ts Planejamento e limites da importação em lote
server/powerbi*.ts   Leitura PBIX/PBIT/PBIP, baseline, planos e testes do laboratório
src/components/PowerBI*.tsx Upload/pasta, inventário, assessment, homologação e prévia
src/lib/powerbi-batch.ts Execução do lote e empacotamento PBIP em memória
src/lib/powerbi-blueprint.ts Blueprint HTML offline, sem dados
public/              Recursos estáticos
.env.example         Modelo de configuração sem credenciais
```
