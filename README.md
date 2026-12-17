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

Con Supabase: usa `/signup` o `/login` con tu cuenta real.  
Modo demo local (sin env): `demo@equipomerino.com` / `demo-local`.

## Despliegue público gratis

### 1. Supabase
1. Crea proyecto en [supabase.com](https://supabase.com) (free).
2. SQL Editor → pega y ejecuta [`supabase/schema.sql`](supabase/schema.sql).
3. Settings → API → copia `Project URL` y `anon public` key.

### 2. Vercel
1. Sube este repo a GitHub / Git.
2. [vercel.com](https://vercel.com) → Import project.
3. Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy → URL pública tipo `https://merino-arena.vercel.app`.

Cualquiera ve concursos publicados. El panel `/app` requiere login.

## Rutas

| Ruta | Uso |
|------|-----|
| `/` | Landing + concursos públicos |
| `/s/[slug]` | Concurso público |
| `/s/[slug]/c/[id]` | Lista / resultados |
| `/login` `/signup` | Acceso organizadores |
| `/app/[org]/shows` | Gestión |
| `.../timing` | Cronómetro |
| `.../balance` | Cargos y pagos |

## Marca

Paleta: ink / turf / chalk / brass / live. Logos en `public/brand/`.
