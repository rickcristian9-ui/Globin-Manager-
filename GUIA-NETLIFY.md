# Colocar o GLOBIN MANAGER online

Arrastar o zip no Netlify (Drop) NÃO funciona: o projeto precisa ser compilado. O caminho é GitHub → Netlify.

## Atualizar um site já publicado (no computador)
1. Instale o **GitHub Desktop** (desktop.github.com) e entre na sua conta.
2. File → Clone repository → escolha o repositório do site → Clone.
3. Repository → Show in Explorer.
4. Extraia o zip novo, entre na pasta `globin-manager`, selecione tudo, copie e cole na pasta do repositório, escolhendo **substituir**.
5. No GitHub Desktop: escreva "versão 7" em Summary → Commit → **Push origin**.
6. Rode o `supabase/schema.sql` de novo no Supabase.
7. O Netlify publica sozinho. Quando o deploy ficar "Published", abra `/status` e confira "Versão 7".

## 1. Banco (Supabase, grátis)
supabase.com → New project → SQL Editor → cole TODO o `supabase/schema.sql` → Run.
Pode rodar de novo quantas vezes quiser.

## 2. Código (GitHub)
Crie um repositório **privado** e envie o conteúdo da pasta `globin-manager`. Use um computador: o celular não envia pastas direito.

## 3. Netlify
app.netlify.com → Add new project → Import an existing project → GitHub.
Em Project configuration → Environment variables, crie:

| Nome | Onde pegar (Supabase → Project Settings → API) |
|---|---|
| `SUPABASE_KEY_PUBLISH` | chave publishable / anon |
| `SUPABASE_KEY` | chave secret / service_role (nunca mostre a ninguém) |

## 4. Publicar
Deploys → Trigger deploy. Depois abra `https://SEU-SITE.netlify.app/status`: os itens precisam estar com ✅.

## 5. Sua conta
1. `/login` → Criar conta.
2. `/criador` → senha do Criador. Lá estão patentes, cargos WL/CGEX/CDE e as **contas ativas**.
3. Dê o cargo WL só a quem você confia totalmente: ele dá qualquer patente, inclusive o Supremo Comando.

## 6. UP por código no grupo (ID 1037152303)
1. create.roblox.com → Open Cloud → API Keys → Create. Adicione a API de grupos, escolha o seu grupo e marque leitura e escrita.
   - A conta dona da chave precisa poder gerenciar membros e estar ACIMA das patentes que o site vai entregar.
   - Em IP permitido use `0.0.0.0/0` (o Netlify não tem IP fixo).
2. No Netlify crie `ROBLOX_OPEN_CLOUD_KEY` (e, se quiser, `ADMIN_PANEL_SECRET` com 16+ caracteres). Publique de novo.
3. Os cargos do grupo precisam começar com a sigla: `[CB] Cabo`, `[3 SGT] Terceiro-Sargento`, `[REB] ...`, `[SCR] ...`, `[CR] ...`. Se uma sigla for diferente, preencha o `roleId` em `src/config/ebHierarchy.js`.
4. Jogadores usam `/up`. Quem emite códigos usa `/up/admin`.

### Regras
- Código comum: só a próxima patente, um militar, uso único, com carência (CDP). Emite quem é Aspirante ou acima (praças) ou está 2 escalões acima.
- WL, `[CR]`, `[SCR]` e `[REB]`: qualquer patente, sem carência, sempre com registro.
- A carência conta a partir do último UP feito pelo site. Ajuste as horas em `ebHierarchy.js` (`cdpHours`).

### Login oficial do Roblox (opcional)
Creator Dashboard → OAuth 2.0 Apps → escopos `openid` e `profile` → Redirect URL `https://SEU-SITE.netlify.app/api/auth-roblox-callback`.
No Netlify: `ROBLOX_OAUTH_CLIENT_ID`, `ROBLOX_OAUTH_CLIENT_SECRET`, `NEXT_PUBLIC_APP_URL`.
O Roblox limita apps OAuth não revisados a poucos usuários; até a aprovação, use o código na bio.
`VERIFY_MODE`: `bio_or_oauth` (padrão), `oauth_strict` ou `group_check_only`.

## Verificação do Discord (opcional)
discord.com/developers → New Application → OAuth2 → Redirect `https://SEU-SITE.netlify.app/api/auth/discord`.
No Netlify: `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `NEXT_PUBLIC_APP_URL`.

## Créditos do Netlify
Cada publicação em produção gasta créditos: junte suas mudanças antes de publicar.
Projetos Supabase grátis podem pausar sem uso; reative no painel.

## Se algo falhar
Copie o erro (Deploys → deploy vermelho → log, ou o texto em `/status`) e envie no chat.
