# Databricks Text-to-Dashboard

Pesquisa, arquitetura e MVP controlado para transformar pedidos em linguagem natural em dashboards React interativos e relatórios HTML autocontidos, usando Databricks Genie, SQL warehouse e Unity Catalog.

**Versão atual:** `0.2.0` · [notas da versão](CHANGELOG.md) · [apresentação em PPTX](apresentacoes/text-to-dashboard-v020/text-to-dashboard-v020.pptx) · [fonte editável](apresentacoes/text-to-dashboard-v020/text-to-dashboard-v020.pptd)

## Entregáveis principais

- O [MVP React + BFF](app/README.md) implementa pergunta em texto livre, três recomendações visuais, seis modelos de dashboard, modo demonstração, OAuth/OBO + Genie, Databricks Apps e exportação HTML interativa. Um deploy e quatro perguntas reais foram validados com uma identidade; as correções locais da v0.2.0 ainda precisam ser publicadas e revalidadas no Apps.
- A [especificação de reconstrução](docs/ESPECIFICACAO-RECONSTRUCAO.md) reúne arquitetura, contratos, endpoints, fluxos OAuth/Genie, normalização visual, segurança, configuração, testes, limitações e referências para análise por outra LLM ou reimplementação.
- A [configuração assistida](docs/CONFIGURACAO-ASSISTIDA.md) oferece um assistente guiado (`npm run setup`) que consulta Apps, Genie e warehouses somente para leitura e recomenda um modo sem bloquear a escolha: Apps, React+BFF ou HTML permanecem disponíveis. Comandos diretos: `setup:apps`, `setup:local` e `setup:html`. O [roteiro do Free Edition](docs/SIMULACAO-FREE-EDITION.md) orienta login, Genie, deploy e primeira consulta. As instruções para agentes estão em `AGENTS.md` e `.github/copilot-instructions.md`.
- O [guia de entrega e Teams](docs/ENTREGA-E-TEAMS.md) compara React local/externo, Apps, HTML, Genie oficial, Adaptive Card, Teams Tab e iframe. A fase implementada do Teams customizado recebe texto no bot externo e devolve cartão + link autenticado para revisar/gerar; não executa HTML/React na mensagem nem gera dados reais sem a interface.
- O [playbook do usuário](docs/PLAYBOOK-USUARIO.md) explica, sem jargões, como perguntar, escolher um modelo, interpretar KPIs e gráficos, exportar HTML e compartilhar dados com segurança.
- O [aceite funcional e de governança](docs/ACEITE-FUNCIONAL-GOVERNANCA.md) preserva as evidências das quatro perguntas reais, os achados AF-01 a AF-06, a validação local da v0.2.0 e os testes multiusuário ainda pendentes.
- O [relatório completo](relatorio-dashboards-html-databricks.md) analisa 204 repositórios públicos das organizações `databrickslabs` e `databricks-solutions`, compara as alternativas e propõe arquiteturas com front-end separado e governança.
- O [catálogo funcional dos 204 repositórios](catalogo-funcional-repositorios-databricks.md) resume, projeto por projeto, situação, última atualização pública, capacidades documentadas, problema resolvido, impacto potencial e aderência ao texto-to-dashboard. Os impactos são hipóteses de valor, não resultados medidos.
- A [galeria interativa de modelos](galeria-modelos/README.md) permite escolher a apresentação antes da geração, comparando seis modelos e 18 gráficos com dados sintéticos.

## Fluxograma do projeto

```mermaid
flowchart LR
  U[Usuário escreve uma pergunta] --> S[Sugestão de três modelos]
  T[Teams: cartão + link] --> S
  S --> C{Escolha humana do layout}
  C -->|dados reais| A[React + BFF local/externo ou Databricks Apps]
  C -->|demonstração| D[Dados sintéticos]
  A --> I[OAuth/OBO: identidade do usuário]
  I --> G[Databricks Genie Space/Agent]
  G --> W[SQL warehouse]
  W --> UC[Tabelas, views e permissões no Unity Catalog]
  UC --> G
  G --> N[Normalização e DashboardSpec validado]
  D --> N
  N --> R[Dashboard React interativo]
  R --> H[HTML autocontido e interativo]
  H --> O[Snapshot offline: filtros e pesquisa]
  R --> F[Revisão de KPIs, gráficos, tabela, narrativa e SQL]
```

**Fronteira de governança:** o navegador não recebe tokens Databricks nem client secret. No caminho real, o BFF consulta o Genie com a identidade do usuário. O HTML é uma cópia offline dos dados exibidos; não reautentica, não atualiza e não pode ser revogado depois do download.

## MVP React + Databricks

O diretório `app/` contém o MVP com React, ECharts e BFF Express. O usuário escreve uma pergunta, escolhe entre três modelos recomendados e recebe KPIs, gráficos, narrativa, tabela, SQL e perguntas de continuação. Cada dashboard pode ser baixado como **HTML autônomo e interativo**, com filtros locais e funcionamento offline. O modo demonstração usa dados sintéticos e não consulta o Databricks.

```bash
cd app
npm ci
cp .env.example .env
npm run dev
```

Abra `http://localhost:7100` e selecione **Explorar demonstração**. Se a porta estiver ocupada, o servidor escolhe outra em uma faixa limitada e mostra a URL real; no modo Apps, a porta da plataforma é preservada. Para habilitar a conexão real, use a configuração assistida ou preencha o `.env` com um OAuth App e um Genie Space. Tokens e client secret permanecem no BFF.

### Estado das evidências

- **Real, 16/12/2026:** deploy no Databricks Apps e quatro perguntas Bakehouse concluídas com uma identidade. SQL, tabelas e narrativas foram coerentes, mas IDs, KPIs, ordenação e séries temporais geraram restrições AF-01 a AF-04.
- **Local, v0.2.0:** as quatro restrições foram corrigidas no normalizador e cobertas por regressões. A suíte tem **56 testes aprovados**; lint, build e abertura automática do HTML no Chrome offline também foram verificados. O cenário trimestral sintético soma 66.471 em seis produtos e usa barras horizontais.
- **Pendente no Apps:** publicar a v0.2.0 e repetir as quatro perguntas reais. A versão atualmente publicada não deve ser descrita como contendo essas correções.
- **Pendente para piloto ampliado:** segunda identidade, acesso negado controlado, erros reais, auditoria persistente e store externo de sessões. Teams oficial/customizado também possui aceites próprios pendentes.

## Regras visuais da v0.2.0

- IDs e colunas de ranking não viram medidas nem KPIs.
- Rankings são ordenados pela primeira medida válida quando o pedido indica “maior”, “maiores”, “top” ou “ranking”.
- Medidas aditivas mostram soma e quantidade de linhas; medidas não aditivas identificam “primeira linha”, sem fingir um total.
- Dimensões múltiplas formam rótulos compostos; ano + trimestre formam períodos como `Q2/2024`.
- Múltiplos períodos usam `seriesField` para separar categorias; período único usa barras por categoria.
- React e HTML compartilham o mesmo `DashboardSpec` e as mesmas opções visuais.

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

## Verificações do MVP

```bash
cd app
npm test
npm run lint
npm run build
npm run test:offline:chrome
npm audit
```

O teste de Chrome gera artefatos locais ignorados pelo Git em `artifacts/`, abre o HTML automaticamente, verifica três gráficos, pesquisa, filtro e ausência de requisições HTTP/HTTPS. Requer Google Chrome ou `CHROME_BIN` apontando para o executável.

## Conclusões principais da pesquisa

- **Menor esforço com governança:** React + AI/BI embedding + backend-for-frontend (BFF).
- **Maior personalização e aderência ao texto livre:** React + ECharts/TanStack Table + BFF + Genie/SQL.
- **Relatório HTML para download:** Agent Foundry é a base mais próxima, mas o HTML analisado era estático.
- **HTML autônomo interativo:** adequado para snapshots offline; não substitui autenticação e governança online.
- Não foi encontrado um repositório pronto que entregue genericamente todo o fluxo texto livre → Databricks → biblioteca de layouts e gráficos → React interativo + HTML interativo para download.

## Diagramas e dados da pesquisa

- `arquitetura-react-databricks-governanca.svg`: arquitetura React com BFF, identidade e Unity Catalog.
- `arquitetura-relatorio-html-databricks.svg`: fluxo de texto livre para relatório HTML.
- `catalogo-repositorios-por-capacidade.png`: distribuição dos 204 projetos por capacidade principal.
- `databrickslabs-repos.json`, `databricks-solutions-repos.json`, `readme-inventory.json` e `screening.json`: metadados e triagem.
- `fetch_readmes.py` e `screen_repos.py`: coleta e classificação por sinais de HTML, dashboards, Genie, linguagem natural e visualização.

A coleta original foi realizada em 15 de dezembro de 2026; mudanças posteriores nos projetos e na documentação não estão incorporadas. A análise foi documental e de código-fonte, com inspeção aprofundada dos candidatos mais aderentes, não uma auditoria linha a linha de todos os repositórios.

## Escopo da v0.2.0

Este repositório contém **pesquisa, catálogo funcional, arquitetura, galeria visual, especificação, playbook, apresentação e um MVP React + BFF**. A versão é um **MVP controlado**, não uma declaração de prontidão para produção ou governança multiusuário. Consulte o [changelog](CHANGELOG.md) e o [aceite](docs/ACEITE-FUNCIONAL-GOVERNANCA.md) antes de reutilizar ou publicar em outro workspace.
