# Databricks Text-to-Dashboard

Pesquisa e arquitetura para criar relatórios HTML e dashboards interativos em React a partir de pedidos em linguagem natural, usando Databricks, Genie, SQL Statement Execution, AI/BI e Unity Catalog.

## Entregáveis principais

- O [relatório completo](relatorio-dashboards-html-databricks.md) analisa 204 repositórios públicos das organizações `databrickslabs` e `databricks-solutions`, compara as alternativas e propõe arquiteturas com front-end separado e governança.
- O [catálogo funcional dos 204 repositórios](catalogo-funcional-repositorios-databricks.md) resume, projeto por projeto, situação, última atualização pública, capacidades documentadas, problema resolvido, impacto potencial e aderência ao texto-to-dashboard. Os impactos são hipóteses de valor, não resultados medidos.
- A [galeria interativa de modelos](galeria-modelos/README.md) permite escolher a apresentação antes da geração, comparando seis modelos e 18 gráficos com dados sintéticos.

## Galeria de modelos

A galeria demonstra:

- **Visão executiva:** linha comparativa, barras e rosca.
- **Performance comercial:** funil, barras horizontais e dispersão.
- **Operação em tempo real:** área, gauge e heatmap.
- **Explorador analítico:** coorte, boxplot e treemap.
- **Relatório financeiro:** waterfall, linha comparativa e rosca.
- **Qualidade & governança:** radar, barras e combinação barras + linha.

Também é possível alterar o período, comparar finalidades e limitações, copiar um prompt e baixar um `DashboardSpec` em JSON. Não há conexão com Databricks nem dados reais.

```bash
cd galeria-modelos
npm install
npm run dev
```

## Conclusões principais

- **Menor esforço com governança:** React + AI/BI embedding + backend-for-frontend (BFF).
- **Maior personalização e aderência ao texto livre:** React + ECharts/TanStack Table + BFF + Genie/SQL.
- **Relatório HTML para download:** Agent Foundry é a base mais próxima, mas o HTML atual é estático.
- **HTML autônomo interativo:** adequado para snapshots offline; não substitui autenticação e governança online.

## Diagramas

- `arquitetura-react-databricks-governanca.svg`: arquitetura React com BFF, identidade e Unity Catalog.
- `arquitetura-relatorio-html-databricks.svg`: fluxo de texto livre para relatório HTML.
- `catalogo-repositorios-por-capacidade.png`: distribuição dos 204 projetos por capacidade principal.
- As versões PNG dos dois diagramas de arquitetura também estão incluídas.

## Dados e scripts da pesquisa

- `databrickslabs-repos.json` e `databricks-solutions-repos.json`: metadados públicos dos repositórios inventariados.
- `readme-inventory.json`: inventário da obtenção dos READMEs.
- `screening.json`: sinais e classificação usados na triagem.
- `fetch_readmes.py`: baixa os READMEs públicos usando o GitHub CLI autenticado.
- `screen_repos.py`: pontua os READMEs por sinais de HTML, dashboards, Genie, linguagem natural e visualização.
- `append_inventory.py`: script usado para acrescentar o apêndice ao relatório; não deve ser executado novamente sobre a versão final sem remover o apêndice anterior.

Para repetir a triagem a partir dos metadados incluídos:

```bash
python fetch_readmes.py
python screen_repos.py
```

Os READMEs baixados não são versionados. A coleta original foi realizada em 15 de dezembro de 2026; mudanças posteriores nos projetos e na documentação não estão incorporadas.

## Escopo

Este repositório contém **pesquisa, catálogo funcional, dados de triagem, arquitetura e uma galeria visual de apoio**. Não contém a implementação do aplicativo React final, conexão com Databricks, deploy em Databricks Apps ou testes operacionais em um workspace. A análise dos 204 projetos foi documental e de código-fonte, com inspeção aprofundada dos candidatos mais aderentes, não uma auditoria linha a linha de todos os repositórios.
