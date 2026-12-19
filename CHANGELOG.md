# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui. O versionamento reflete o estado do MVP e não representa certificação de produção.

## [Não versionado] — 2026-12-18

### Adicionado

- Inventário **Nomes completos dos visuais** no React e no blueprint Power BI, preservando títulos integrais fora do canvas; quebra responsiva de KPIs, títulos, valores e categorias longas e espaço dinâmico para rótulos de barras horizontais.
- Regressões de integridade visual para React, blueprint e ECharts, com aceite em desktop de 1440 px e celular de 375 px.
- Caminho `npm run setup:no-cli` com recomendação da melhor rota localmente configurada: Apps/BFF HTTPS já publicado, React+BFF com OAuth pronto ou HTML/demonstração. As alternativas permanecem disponíveis e nenhum recurso é criado.
- Fallback automático para o caminho Sem CLI quando `npm run setup` não encontra o Databricks CLI; `setup:html` agora também independe desse executável. Azure CLI e Teams CLI não são chamados.
- `npm run setup:auto`: orquestração sem perguntas com health check publicado/local, fallback técnico explícito, abertura do navegador, reutilização de instância saudável e servidor local vinculado ao assistente. `setup:auto -- --demo` força a demonstração sintética; 401/403 nunca acionam bypass de permissões.
- Testes de recomendação, escolha manual, validação HTTPS e execução real dos fluxos HTML/fallback com `PATH` sem o Databricks CLI.

- Laboratório **Importar Power BI** na fábrica agêntica, com upload autenticado de PBIX, PBIT e ZIP de PBIP.
- Importação em lote por múltiplos arquivos ou pasta PBIP, com até 12 relatórios/projetos, agrupamento de possíveis versões, observabilidade agregada e falhas isoladas por item.
- `PowerBIMigrationAssessment` v2 com baseline/fingerprint SHA-256, métricas de tabelas, joins, regras, indicadores e big numbers, além de partições, RLS, linhagem e objetos Databricks com nome triplo.
- Mapa Power BI ↔ Databricks por tabela, com caminho completo/incompleto e estado explícito `not-verified` para o Unity Catalog; nenhuma existência ou permissão é presumida.
- Recomendações determinísticas de performance, governança, ontologia e segurança, priorizadas por evidências e acompanhadas de referências oficiais.
- `PowerBIPerformanceEvidence` e comparativo por baseline para abertura do relatório e visuais, durações DAX opcionais, tolerâncias, ganhos/regressões/equivalências/pendências e download do resultado; o JSON bruto do Performance Analyzer ainda não é importado diretamente.
- Tempo real da análise estrutural no BFF, apresentado separadamente do tempo de abertura do Power BI e do destino.
- Matriz de homologação com evidências Power BI/destino, tolerâncias, diagnóstico de divergências, até três ciclos de correção estrutural e histórico de até 20 tentativas no download; números ausentes nunca viram zero e divergências não são mascaradas copiando o original.
- Contrato `PowerBIReportSpec` para páginas, visuais, posições, campos, filtros, tema, tabelas, colunas, medidas DAX, partições, relacionamentos, RLS e linhagem quando legíveis.
- Leitura seletiva em memória com limites de arquivo/ZIP, sem descompactar dados ou `DataModel` binário e sem persistir o arquivo.
- Estúdio **Planejar e simular** para Power BI sem acesso às origens: quatro modos de acesso declarados, estratégias as-is/seletiva/aprimoramento/redesenho e destinos React Apps, React+BFF, HTML, AI/BI e cópia PBIP/TMDL.
- Seleção de páginas, visuais e medidas com fechamento de dependências DAX, filtros, tabelas, colunas, joins e RLS; novas medidas/colunas planejadas sem mutar a baseline nem regravar PBIX.
- Gêmeo sintético local reproduzível, amostra JSON, seis layouts, prévia React e HTML interativo, integridade referencial e observabilidade de medidas avaliadas/não avaliadas. DAX simples é calculado apenas sobre a massa fictícia; expressões não suportadas permanecem sem valor.
- Script Python para `databrickslabs/dbldatagen`, com volume de carga separado da amostra, PK/FK e `WRITE_TO_UC = False`; nenhuma execução Spark ou gravação UC faz parte deste incremento.
- Matriz com **sete rotas**: manter Power BI + Databricks SQL, AI/BI + metric views, AI/BI publicado/incorporado, React + BFF, HTML offline, Genie + ontologia Power BI e transição híbrida.
- Endpoint de link Power BI/Fabric com validação e resposta explícita `501 POWERBI_ONLINE_NOT_CONFIGURED`; OAuth Microsoft não é simulado.
- Documento `docs/POWERBI-PARA-DATABRICKS.md` com projetos reutilizáveis, arquitetura, matriz, limites e referências; especificação e playbook atualizados.
- Revisão dos aceleradores `power-bi-on-databricks-quickstarts`, `databrickslabs/kasal` e `databricks-forge`, além das ideias de revisão humana e evidências de `gustocezar/fabrica-agentica-databricks`.
- Inventário GitHub atualizado para **205 repositórios** (194 ativos e 11 arquivados), incluindo `databricks-solutions/unity-gateway-budgets`; a triagem documental original de 204 projetos foi preservada e o novo README foi lido.
- Testes de PBIT/PBIR, PBIX legado, PBIP/TMDL, DAX, RLS, linhagem, API, blueprint, CSP e escape; validação local dos fixtures públicos Bakehouse.

### Corrigido

- Nomes longos não são mais truncados por reticências nos KPIs, títulos e metadados das prévias migradas; cabeçalho móvel, cartões e gráficos mantêm alinhamento e quebra de linha.
- O blueprint síncrono usa `try/catch` em vez de encadear `.catch()` em um retorno indefinido, eliminando o erro de execução detectado no Chrome.
- O assessment permanece montado quando sua aba está oculta; tempos importados e estado da homologação não são mais descartados ao alternar para modelo/linhagem e voltar.
- O blueprint offline remove URLs das referências de recomendações na cópia incorporada, preservando a política sem rede.
- O React e o runtime HTML distinguem amostra sintética limitada de resultado real limitado pelo BFF; seleção com páginas conserva filtros do relatório e colunas calculadas entre tabelas fecham os joins necessários.

### Validação local

- **106 testes aprovados** na regressão que inclui o laboratório Power BI, o comparativo de desempenho, o estúdio de migração/gêmeo sintético, a integridade visual e os fluxos Sem CLI/automáticos; lint, build e `npm audit` com 0 vulnerabilidades conhecidas. O `setup:auto --demo` foi executado sem Databricks CLI, respondeu HTTP 200 no health check e encerrou sem servidor remanescente.
- Aceite com PBIT de nomes longos e 11 visuais: React estrutural, dashboard React, blueprint e HTML offline verificados em 1440/375 px, sem overflow horizontal nem erros de console. Nomes completos ficam disponíveis no inventário e o blueprint não apresenta mais o erro de `.catch()` síncrono. Detalhes na seção 18 do aceite.
- Chrome offline: três canvas, pesquisa `1 de 5 linha(s) incorporadas`, filtro aplicado/restaurado e nenhuma requisição HTTP/HTTPS.
- Aceite do estúdio com PBIT: migração completa, seletiva, aprimoramento, redesenho e performance; downloads de plano/amostra/script/HTML, sintaxe Python aprovada e HTML sintético aberto offline. Desktop 1440 px e mobile 375 px sem overflow da página, console e HTTP sem erros. Detalhes na seção 15 do aceite.
- Aceite local do assessment v2 com PBIT e PBIP: seis recomendações, seis linhagens Databricks e 12 observações de performance por arquivo; evidência sintética com 2 ganhos, 1 regressão, 1 equivalência e 8 pendências, preservada ao alternar abas. Viewports 1440/375 px sem overflow da página, importação HTTP 200 e console sem erros. Detalhes na seção 14 do aceite.
- Aceite visual local anterior dos fixtures PBIT/PBIP, sete destinos, downloads e quatro viewports sem overflow horizontal; assessment com oito cartões, divergência numérica sintética diagnosticada, reconciliação em três tentativas, lote com versões e pasta PBIP sem falhas. Detalhes nas seções 11 e 12 do aceite.

### Validação no Databricks Apps

- Bundle validado e incremento publicado no app `text-to-dashboard` existente em 17 de dezembro de 2026; 26 arquivos enviados, nenhum removido e nenhum recurso de nuvem criado, alterado ou removido.
- App iniciado e tráfego comutado com sucesso. Workspace, Genie Space, escopo `genie`, marca padrão e quatro perguntas Bakehouse preservados.
- Fixture PBIT público importado pela interface publicada: baseline `5b1633268bcb97b8`, 1 página, 11 visuais, 6 tabelas, 51 colunas, 1 medida, 5 relacionamentos e 0 papéis RLS; assessment com oito cartões, 3 indicadores, 2 big numbers, 6 partições e 6 fontes Databricks.
- Evidência sintética importada no Apps resultou em **Escopo homologado**, comprovando o comportamento da matriz nessa massa de teste, não a reconciliação de valores reais.
- Lote PBIT + PBIP: duas baselines (`5b1633268bcb97b8` e `11a3d43a1cfbcad5`), zero grupos de versões e zero falhas, com ambos os relatórios sem dados. Evidências detalhadas na seção 13 do aceite.

### Limites explícitos

- O laboratório não estava no deploy v0.2.0; seu incremento posterior foi publicado e verificado no Databricks Apps em 17 de dezembro de 2026, com uma identidade e fixtures públicos.
- O incremento de recomendações, linhagem ampliada e comparativo de performance é local e ainda não foi publicado no Databricks Apps.
- Recomendações são propostas determinísticas, não mudanças executadas. O mapa Databricks não consulta o Unity Catalog e permanece `not-verified` até validação autenticada.
- O comparativo de performance depende de tempos fornecidos para origem e destino. O export bruto do Performance Analyzer ainda exige transcrição para o modelo canônico; tempo de análise estrutural não é tempo de abertura e ganho de performance não homologa valores.
- Não há dados reais conectados, tradução DAX completa/Power Query, publicação AI/BI ou migração de permissões. A avaliação local limita-se a agregações DAX simples sobre dados fictícios e não homologa produção. A reconciliação numérica usa evidências fornecidas; ainda não busca valores autonomamente no Power BI/DataModel e não persiste tentativas em banco.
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
