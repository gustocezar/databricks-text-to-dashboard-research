# Changelog

Todas as mudanças relevantes deste projeto são registradas aqui. O versionamento reflete o estado do MVP e não representa certificação de produção.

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

### Pendente e não validado por este release

- Publicação da v0.2.0 no Databricks Apps e repetição das quatro perguntas reais. O deploy anterior continua classificado como **apto com restrições** até essa nova rodada.
- Download e abertura automática do HTML de um novo resultado real.
- Segunda identidade, acesso negado controlado, isolamento real de sessões/conversas, 401/403/429, timeout e resultado vazio reais.
- Auditoria persistente, store externo de sessões, ontologia formal e demais requisitos de produção distribuída.
- Revisão do calendário fiscal (AF-06), melhoria da recomendação por intenção (AF-05) e aceites pendentes dos canais Teams/AI/BI.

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
