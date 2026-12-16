# Databricks Text-to-Dashboard

Pesquisa e arquitetura para criar relatórios HTML e dashboards interativos em React a partir de pedidos em linguagem natural, usando Databricks, Genie, SQL Statement Execution, AI/BI e Unity Catalog.

## Entregáveis principais

- O [MVP React + BFF](app/README.md) implementa pergunta em texto livre, três recomendações visuais, seis modelos de dashboard, modo demonstração, integração OAuth/OBO + Genie, autorização por usuário no Databricks Apps e exportação HTML interativa. O deploy e a consulta real ainda dependem de validação no workspace do usuário.
- A [especificação de reconstrução](docs/ESPECIFICACAO-RECONSTRUCAO.md) reúne arquitetura, contratos, endpoints, fluxos OAuth/Genie, segurança, configuração, testes, limitações e referências para análise por outra LLM ou reimplementação.
- A [configuração assistida](docs/CONFIGURACAO-ASSISTIDA.md) oferece um assistente guiado (`npm run setup`) que consulta Apps, Genie e warehouses somente para leitura e recomenda um modo sem bloquear a escolha: Apps, React+BFF ou HTML permanecem disponíveis. Comandos diretos: `setup:apps`, `setup:local` e `setup:html`. O [roteiro do Free Edition](docs/SIMULACAO-FREE-EDITION.md) orienta login, Genie, deploy e primeira consulta. As instruções para agentes estão em `AGENTS.md` e `.github/copilot-instructions.md`.
- O [guia de entrega e Teams](docs/ENTREGA-E-TEAMS.md) compara React local/externo, Apps, HTML, Adaptive Card, Teams Tab e iframe. A fase implementada do Teams recebe texto no bot externo e devolve cartão + link autenticado para revisar/gerar; não executa HTML/React na mensagem nem gera dados reais sem a interface.
- O [playbook do usuário](docs/PLAYBOOK-USUARIO.md) explica, sem jargões, como perguntar, escolher um modelo, conferir resultados, exportar HTML e compartilhar dados com segurança.
- O [relatório completo](relatorio-dashboards-html-databricks.md) analisa 204 repositórios públicos das organizações `databrickslabs` e `databricks-solutions`, compara as alternativas e propõe arquiteturas com front-end separado e governança.
- O [catálogo funcional dos 204 repositórios](catalogo-funcional-repositorios-databricks.md) resume, projeto por projeto, situação, última atualização pública, capacidades documentadas, problema resolvido, impacto potencial e aderência ao texto-to-dashboard. Os impactos são hipóteses de valor, não resultados medidos.
- A [galeria interativa de modelos](galeria-modelos/README.md) permite escolher a apresentação antes da geração, comparando seis modelos e 18 gráficos com dados sintéticos.

## MVP React + Databricks

O diretório `app/` contém o MVP local com React, ECharts e BFF Express. O usuário escreve uma pergunta, escolhe entre três modelos recomendados e recebe KPIs, gráficos, narrativa, tabela, SQL e perguntas de continuação. Cada dashboard pode ser baixado como **HTML autônomo e interativo**, com filtros locais e funcionamento offline. O modo demonstração usa dados sintéticos e não consulta o Databricks.

```bash
cd app
npm install
cp .env.example .env
npm run dev
```

Abra `http://localhost:7100` e selecione **Explorar demonstração**. Se a porta estiver ocupada, o servidor escolhe outra em uma faixa limitada e mostra a URL real; no modo Apps, a porta da plataforma é preservada. Para habilitar a conexão real, preencha o `.env` com um OAuth App e um Genie Space; o [guia do aplicativo](app/README.md) documenta arquitetura, permissões, execução, segurança e limitações. Tokens e client secret permanecem no BFF.

A integração OAuth/OBO + Genie e o modo Databricks Apps estão implementados, mas **não foram validados com deploy e consulta real**. O manifesto do Apps foi aceito pelo validador do CLI; o fluxo demo, os contratos e os testes mockados já foram verificados.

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

Este repositório contém **pesquisa, catálogo funcional, dados de triagem, arquitetura, galeria visual e um MVP React + BFF**. O MVP inclui demonstração local, integração OAuth/OBO + Genie e modo Databricks Apps com autorização do usuário. O manifesto foi validado pelo CLI, mas o deploy e a consulta real continuam pendentes. A análise dos 204 projetos foi documental e de código-fonte, com inspeção aprofundada dos candidatos mais aderentes, não uma auditoria linha a linha de todos os repositórios.
