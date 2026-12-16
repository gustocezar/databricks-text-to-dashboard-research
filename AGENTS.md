# AGENTS.md — Databricks Text-to-Dashboard

## Objetivo

Manter e executar o fluxo texto livre → escolha de layout → Databricks Genie → React interativo → HTML interativo, com OAuth/OBO e segredos somente no BFF.

Antes de alterar arquitetura, leia:

- `docs/ESPECIFICACAO-RECONSTRUCAO.md`
- `app/README.md`
- `docs/CONFIGURACAO-ASSISTIDA.md` para setup
- `docs/PLAYBOOK-USUARIO.md` para validar a experiência

## Configuração assistida

O usuário prefere que o agente execute a configuração e deixe para ele apenas informações essenciais, confirmações e login pelo navegador.

1. Verifique Node.js 22.12+ e Databricks CLI atual.
2. Se faltar software, proponha a instalação oficial e aguarde confirmação.
3. Execute `cd app && npm run setup`.
4. Deixe o usuário concluir login e consentimento no navegador.
5. O assistente pode criar Genie Agent e OAuth App somente após apresentar o resumo e receber `CRIAR` do usuário.
6. Execute os testes antes de iniciar o aplicativo.
7. Inicie com `npm run dev -- --host 127.0.0.1 --port 7100` somente quando solicitado.

Não declare conexão real validada apenas porque o `.env` foi criado. Exija login real, pergunta simples, conferência de SQL/números e teste de permissões.

## Regras de segurança

- Nunca imprimir ou colar no chat `.env`, access token, refresh token, client secret ou `SESSION_SECRET`.
- Não executar `databricks auth token` diretamente em saída visível; o assistente já captura o valor em memória.
- Não versionar `.env` nem arquivos com credenciais.
- Não criar, atualizar ou excluir recursos na nuvem sem confirmação explícita do usuário para aquela ação.
- Não trocar OAuth/OBO por service principal compartilhado ou PAT para simplificar.
- Não contornar erros de permissão; identificar o administrador/permissão necessária.
- Não executar SQL arbitrário fora do fluxo Genie governado.
- Preservar a confirmação `CRIAR` antes de cada criação de recurso.

## Desenvolvimento

Diretório do aplicativo: `app/`.

```bash
npm ci
npm test
npm run lint
npm run build
npm audit
```

Não editar `app/offline-runtime/` manualmente; ele é gerado por `npm run build:offline`.

Manter os seis IDs de modelos e os contratos de `shared/dashboard.ts` compatíveis. Novos tipos visuais exigem atualização conjunta do contrato, renderizador React, runtime offline e testes.

## Git

Não fazer commit nem push sem pedido explícito. Antes de publicar, conferir `git diff --check`, status e ausência de credenciais.
