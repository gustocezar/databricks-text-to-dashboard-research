# Instruções do projeto para GitHub Copilot

Leia também `AGENTS.md` e `docs/ESPECIFICACAO-RECONSTRUCAO.md`.

- Para configurar o Databricks, siga `docs/CONFIGURACAO-ASSISTIDA.md` e execute `cd app && npm run setup` quando o usuário solicitar.
- O usuário fará login e consentimento no navegador. Não peça tokens ou client secret no chat.
- Nunca mostre `.env` ou segredos em prompts, respostas, logs ou commits.
- Antes de criar qualquer recurso Databricks, apresente o resumo e obtenha a confirmação explícita `CRIAR` no assistente.
- Preserve OAuth/OBO, BFF e permissões por identidade; não substitua por PAT ou service principal compartilhado.
- Execute `npm test`, `npm run lint` e `npm run build` após alterações no aplicativo.
- Não afirme que a conexão real foi validada sem evidência de login, consulta e permissões no workspace.
- Não faça commit ou push sem solicitação explícita.
