# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui. O versionamento reflete o estado do MVP e não representa certificação de produção.

## [Não versionado] — 2026-12-17

### Adicionado

- Laboratório **Importar Power BI** na fábrica agêntica, com upload autenticado de PBIX, PBIT e ZIP de PBIP.
- Importação em lote por múltiplos arquivos ou pasta PBIP, com até 12 relatórios/projetos, agrupamento de possíveis versões, observabilidade agregada e falhas isoladas por item.
- `PowerBIMigrationAssessment` com baseline/fingerprint SHA-256, métricas de tabelas, joins, regras, indicadores e big numbers, além de partições, RLS e linhagem.
- Matriz de homologação com evidências Power BI/destino, tolerâncias, diagnóstico de divergências, até três ciclos de correção estrutural e histórico de até 20 tentativas no download; números ausentes nunca viram zero e divergências não são mascaradas copiando o original.
- Contrato `PowerBIReportSpec` para páginas, visuais, posições, campos, filtros, tema, tabelas, colunas, medidas DAX, partições, relacionamentos, RLS e linhagem quando legíveis.
- Leitura seletiva em memória com limites de arquivo/ZIP, sem descompactar dados ou `DataModel` binário e sem persistir o arquivo.
- Prévia React estrutural por página, cobertura por componente, download JSON e blueprint HTML offline navegável.
- Matriz com **sete rotas**: manter Power BI + Databricks SQL, AI/BI + metric views, AI/BI publicado/incorporado, React + BFF, HTML offline, Genie + ontologia Power BI e transição híbrida.
- Endpoint de link Power BI/Fabric com validação e resposta explícita `501 POWERBI_ONLINE_NOT_CONFIGURED`; OAuth Microsoft não é simulado.
- Documento `docs/POWERBI-PARA-DATABRICKS.md` com projetos reutilizáveis, arquitetura, matriz, limites e referências; especificação e playbook atualizados.
- Revisão dos aceleradores `power-bi-on-databricks-quickstarts`, `databrickslabs/kasal` e `databricks-forge`, além das ideias de revisão humana e evidências de `gustocezar/fabrica-agentica-databricks`.
- Inventário GitHub atualizado para **205 repositórios** (194 ativos e 11 arquivados), incluindo `databricks-solutions/unity-gateway-budgets`; a triagem documental original de 204 projetos foi preservada e o novo README foi lido.
- Testes de PBIT/PBIR, PBIX legado, PBIP/TMDL, DAX, RLS, linhagem, API, blueprint, CSP e escape; validação local dos fixtures públicos Bakehouse.

### Validação local

- **74 testes aprovados** na regressão que inclui o laboratório Power BI; lint, build e `npm audit` com 0 vulnerabilidades conhecidas.
- Chrome offline: três canvas, pesquisa `1 de 5 linha(s) incorporadas`, filtro aplicado/restaurado e nenhuma requisição HTTP/HTTPS.
- Aceite visual local dos fixtures PBIT/PBIP, sete destinos, downloads e quatro viewports sem overflow horizontal; assessment com oito cartões, divergência numérica sintética diagnosticada, reconciliação em três tentativas, lote com versões e pasta PBIP sem falhas. Detalhes nas seções 11 e 12 do aceite.

### Validação no Databricks Apps

- Bundle validado e incremento publicado no app `text-to-dashboard` existente em 17 de dezembro de 2026; 26 arquivos enviados, nenhum removido e nenhum recurso de nuvem criado, alterado ou removido.
- App iniciado e tráfego comutado com sucesso. Workspace, Genie Space, escopo `genie`, marca padrão e quatro perguntas Bakehouse preservados.
- Fixture PBIT público importado pela interface publicada: baseline `5b1633268bcb97b8`, 1 página, 11 visuais, 6 tabelas, 51 colunas, 1 medida, 5 relacionamentos e 0 papéis RLS; assessment com oito cartões, 3 indicadores, 2 big numbers, 6 partições e 6 fontes Databricks.
- Evidência sintética importada no Apps resultou em **Escopo homologado**, comprovando o comportamento da matriz nessa massa de teste, não a reconciliação de valores reais.
- Lote PBIT + PBIP: duas baselines (`5b1633268bcb97b8` e `11a3d43a1cfbcad5`), zero grupos de versões e zero falhas, com ambos os relatórios sem dados. Evidências detalhadas na seção 13 do aceite.

### Limites explícitos

- O laboratório não estava no deploy v0.2.0; seu incremento posterior foi publicado e verificado no Databricks Apps em 17 de dezembro de 2026, com uma identidade e fixtures públicos.
- Não há dados conectados, avaliação DAX/Power Query, publicação AI/BI ou migração de permissões. A reconciliação numérica usa evidências fornecidas; ainda não busca valores autonomamente no Power BI/DataModel e não persiste tentativas em banco.
- PBIX binário exige PBIT/PBIP, `pbixray` ou API para ampliar a extração; link privado exige OAuth Microsoft/consentimento.
- `@pbip-tools/tmdl-parser` é usado somente para leitura; seus serializers não são utilizados.

## [0.2.0] — 2026-12-17

### Corrigido

- IDs e colunas de ranking não são mais selecionados como medidas ou KPIs nos resultados do Genie.
- Rankings com “maior”, “maiores”, “top” ou “ranking” são ordenados no BFF pela primeira medida válida, sem depender de `ORDER BY` final no SQL.
- KPIs de medidas aditivas mostram soma das linhas retornadas e quantidade de linhas; medidas não aditivas informam “primeira linha” e “valor não agregado”.
- Dimensões múltiplas formam rótulos compostos, evitando ambiguidade entre pessoas ou categorias com o mesmo primeiro nome.
- Ano e trimestre formam um eixo completo, como `Q2/2024`; múltiplos períodos usam `seriesField` para separar categorias.
- Resultados com um único período usam barras por categoria, em vez de uma linha sem evolução temporal interpretável.
- O React apresenta `chart.note`, mantendo a explicação visual alinhada ao HTML offline.

### Adicionado

- Campo opcional `seriesField` em `ChartSpec`, compartilhado pelo React e pelo runtime HTML.
- Cinco regressões de apresentação Genie para AF-01 a AF-04.
- Script `npm run test:offline:chrome`, que abre o HTML automaticamente no Google Chrome via DevTools, valida três gráficos, pesquisa, filtro e ausência de rede externa e gera captura local.
- Seção de validação local v0.2.0 no aceite, sem apagar as evidências da rodada real anterior.
- Fluxograma Mermaid no README, apresentação técnica/gerencial da v0.2.0 e atualização da especificação e do playbook.

### Validação local

- 56 testes aprovados.
- Lint e build aprovados na regressão final; o build mantém o aviso conhecido de chunk ECharts acima de 500 kB.
- `npm audit`: 0 vulnerabilidades conhecidas nas dependências instaladas.
- HTML sintético aberto automaticamente no Chrome headless, com três canvas, pesquisa `1 de 5 linha(s) incorporadas`, filtro aplicado/restaurado e nenhuma requisição HTTP/HTTPS.
- Cenário trimestral sintético: seis produtos em Q2/2024, soma 66.471 e gráfico `bar-horizontal`.

### Validação real no Databricks Apps

- Build v0.2.0 publicado no mesmo app, com o mesmo Genie Space e escopo `genie`; as quatro perguntas Bakehouse foram restauradas como sugestões iniciais.
- Quatro gerações reais concluídas com HTTP 200, sem truncamento: produtos 55.713 em cinco linhas, franquias 18.960 em cinco, clientes 2.634 em cinco e trimestre 66.471 em seis.
- IDs fora das medidas/KPIs, rankings ordenados, clientes com nome composto e trimestre de período único com barras por produto confirmados no Apps.
- HTML real baixado e aberto automaticamente no Chrome headless: um canvas, seis linhas, pesquisa `1 de 6 linha(s) incorporadas`, filtro `Tokyo Tidbits` aplicado/restaurado e nenhuma requisição HTTP/HTTPS.

### Pendente e não validado por este release

- Segunda identidade, acesso negado controlado, isolamento real de sessões/conversas, 401/403/429, timeout e resultado vazio reais.
- Auditoria persistente, store externo de sessões, ontologia formal e demais requisitos de produção distribuída.
- Revisão do calendário fiscal (AF-06), melhoria da recomendação por intenção (AF-05), renderização de Markdown da narrativa no HTML e aceites pendentes dos canais Teams/AI/BI.

## [0.1.0] — 2026-12-16

### Adicionado

- Pesquisa e catálogo funcional de 204 repositórios das organizações `databrickslabs` e `databricks-solutions`.
- Galeria com seis modelos e 18 gráficos sintéticos.
- MVP React + BFF com texto livre, três recomendações, seis modelos, Genie, OAuth/OBO, Databricks Apps e HTML interativo offline.
- Personalização de marca, perguntas iniciais configuráveis, seleção assistida de modalidade e busca de porta livre.
- Teams fase 1 com Adaptive Card + link autenticado e documentação comparativa dos canais oficiais/customizados.
- Especificação de reconstrução, playbook do usuário e roteiros de configuração/aceite.

### Evidência real histórica

- Deploy no Databricks Apps e quatro perguntas Bakehouse executadas com uma identidade.
- As quatro respostas retornaram dados, SQL, narrativa, tabela e gráfico sem truncamento, classificadas como **aptas com restrições** devido a AF-01 a AF-04 e demais limites registrados no aceite.
