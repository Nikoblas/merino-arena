# Merino Arena

Producto de **Equipo Merino** para gestionar concursos hípicos: días, pruebas, atletas, caballos, clubes, balance interno y cronómetro manual, con web pública.

## Stack gratis

- **Vercel** — hosting público de la web  
- **Supabase** (free) — Postgres + Auth + Realtime (producción multi-usuario)  
- Mientras no configures Supabase, la app usa **modo demo** en `localStorage` (útil para probar UI en tu navegador)

## Desarrollo local

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

Admin de plataforma: `amerino.amenabar@gmail.com` (Aitor).  
El alta pública está desactivada; los usuarios se crean desde `/app/[org]/users`.

## Despliegue público gratis

### 1. Supabase
1. Crea proyecto en [supabase.com](https://supabase.com) (free).
2. SQL Editor → ejecuta [`supabase/schema.sql`](supabase/schema.sql) y luego [`supabase/admin-users.sql`](supabase/admin-users.sql).
3. Settings → API → copia `Project URL`, `anon public` y `service_role` (secret).

### 2. Vercel
1. Sube este repo a GitHub / Git.
2. [vercel.com](https://vercel.com) → Import project.
3. Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (solo servidor; para crear usuarios)
4. Deploy → URL pública tipo `https://merino-arena.vercel.app`.

Cualquiera ve concursos publicados. El panel `/app` requiere login.

## Rutas

| Ruta | Uso |
|------|-----|
| `/` | Landing + concursos públicos |
| `/s/[slug]` | Concurso público |
| `/s/[slug]/c/[id]` | Lista / resultados |
| `/login` | Acceso organizadores |
| `/app/[org]/shows` | Gestión |
| `/app/[org]/users` | Usuarios (solo admin plataforma) |
| `.../timing` | Cronómetro |
| `.../balance` | Cargos y pagos |

## Marca

Paleta: ink / turf / chalk / brass / live. Logos en `public/brand/`.
