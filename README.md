# GLOBIN MANAGER

Painel do Exército Brasileiro do Globin (Next.js + Supabase) com UP por código no grupo Roblox 1037152303.

Publicação: siga o `GUIA-NETLIFY.md`. Desenvolvimento: `npm install && npm run dev` com as variáveis do `.env.example` em `.env.local`.

## UP por código
No Netlify, as rotas `src/app/api/*` viram Functions. Endereços: `/api/auth-roblox-start`, `-callback`, `-session`,
`/api/verificar-bio-start`, `-confirmar`, `/api/consultar-militar`, `/api/gerar-codigo-up`, `/api/resgatar-up`,
`/api/listar-logs-codigos`, `/api/gerenciar-wl-cgex`, `/api/revogar-codigo`.
Hierarquia: `src/config/ebHierarchy.js`. Apoio: `src/lib/eb/core.ts`.
