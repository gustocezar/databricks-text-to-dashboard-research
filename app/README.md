# Databricks Text to Dashboard — MVP React

Aplicativo local que transforma um pedido em texto livre em uma experiência de análise com escolha visual:

1. o usuário descreve a pergunta;
2. o aplicativo recomenda três modelos de relatório;
3. o usuário escolhe o formato;
4. o BFF consulta o Genie com a identidade Databricks do usuário, ou gera dados sintéticos no modo demonstração;
5. a interface apresenta KPIs, gráficos, leitura do resultado, tabela, SQL e perguntas de continuação.

> **Estado atual:** o fluxo de demonstração e os contratos da integração estão implementados e testados. A chamada real ainda não foi validada em um workspace, pois não foram fornecidos host, OAuth App nem Genie Space. Não trate os dados da demonstração como dados empresariais.

## Modelos visuais

- **Visão executiva:** linha, barras e rosca.
- **Performance comercial:** funil, barras horizontais e dispersão.
- **Operação em tempo real:** área, gauge e heatmap.
- **Explorador analítico:** heatmap de coortes, boxplot e treemap.
- **Relatório financeiro:** waterfall, linha comparativa e rosca.
- **Qualidade & governança:** radar, barras e combinação barras + linha.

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

## Conectar um workspace Databricks

### 1. Preparar o Genie

Crie ou escolha um Genie Space com as tabelas e instruções adequadas às perguntas esperadas. O usuário que fará login precisa ter:

- acesso ao workspace e permissão para usar o Genie Space;
- permissão para usar o SQL warehouse associado;
- permissões de leitura necessárias nos objetos do Unity Catalog, como `USE CATALOG`, `USE SCHEMA` e `SELECT`, conforme o caso.

O BFF usa o token do usuário autenticado nas chamadas ao Genie. Assim, a arquitetura foi desenhada para preservar as permissões da identidade, em vez de centralizar os dados em um service principal. Isso ainda precisa ser verificado no workspace real, inclusive com duas identidades e permissões diferentes.

### 2. Cadastrar o OAuth App

Cadastre um aplicativo OAuth confidencial para o workspace, com client ID e client secret, seguindo a documentação Databricks vigente. Configure exatamente este redirect URI para execução local:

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
- `SESSION_SECRET` é obrigatório;
- o cookie de sessão usa `Secure`, portanto a aplicação deve ser servida por HTTPS;
- configure `TRUST_PROXY=true` somente atrás de um proxy confiável;
- o Express serve o conteúdo de `dist/` e as rotas da API no mesmo processo.

Este build contém um servidor de aplicação; não é um site estático e não deve ser publicado como apenas `dist/`.

## Scripts e verificações

```bash
npm test       # testes de sessão, segurança, modelos e normalização Genie
npm run lint   # análise estática
npm run build  # TypeScript + bundle de produção
npm audit      # vulnerabilidades conhecidas das dependências
```

## Limitações conhecidas

- A integração OAuth/Genie real ainda não foi exercitada com credenciais e workspace reais.
- As sessões usam o `MemoryStore` do Express. Isso é adequado ao MVP local, mas não a múltiplas réplicas ou reinícios sem perda de sessão; produção distribuída exige um armazenamento externo e protegido.
- Resultados inline são limitados a 200 linhas por padrão, com teto de 1.000. O frontend mostra no máximo 12 linhas na tabela, embora os gráficos usem o conjunto normalizado recebido.
- Resultados disponibilizados pelo Databricks apenas por links externos assinados não são incorporados ao dashboard nesta versão.
- O tempo máximo de espera do Genie é 90 segundos por padrão, configurável até 180 segundos.
- Ainda não há exportação PDF/HTML, compartilhamento persistente, histórico em banco ou deploy em Databricks Apps.
- O bundle dos gráficos é carregado sob demanda e permanece relativamente grande devido ao ECharts; o build informa um aviso de chunk acima de 500 kB.
- Recomendações de modelos usam regras locais por palavras-chave. A interpretação dos dados e o SQL vêm do Genie somente na conexão real.

## Estrutura principal

```text
src/                 Interface React e gráficos
server/              BFF, OAuth, Genie, sessões e testes
shared/dashboard.ts  Contratos, modelos e recomendações
public/              Recursos estáticos
.env.example         Modelo de configuração sem credenciais
```
