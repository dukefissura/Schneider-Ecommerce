# Scripts de manutenção

Rodam à mão, de dentro de `backend/` (o `.env` é lido do diretório atual):

- `node scripts/create-db.js` — cria o banco `DB_NAME` num MySQL vazio; só serve para montar um ambiente novo.
- `ADMIN_PASSWORD=... node scripts/reset-admin.js` — redefine a senha do admin (o seed do boot só define a senha na criação). Recusa rodar sem `ADMIN_PASSWORD` e não imprime a senha.

Scripts de uso único (criação de categorias, correção de encoding, colunas
`resetToken*`) foram removidos depois de aplicados; estão no histórico do git
(commit `0bc8d11`) se algum dia for preciso consultá-los.
