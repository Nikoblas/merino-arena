# Desplegar Merino Arena gratis y público

## Qué obtienes
- URL pública (ej. `https://merino-arena.vercel.app`) visible por cualquiera.
- Coste: **0 €** en free tier de Vercel + Supabase.

## A) Solo frontend ya (demo)
Sirve para enseñar la marca y el flujo. Los datos viven en el navegador (`localStorage`): cada dispositivo tiene su copia; el cronómetro no se sincroniza entre personas.

```bash
npx vercel
```

O conecta el repo en [vercel.com/new](https://vercel.com/new).

## B) Multi-usuario real (recomendado)

### 1. Supabase (gratis)
1. [supabase.com](https://supabase.com) → New project  
2. SQL Editor → ejecuta todo el archivo `supabase/schema.sql`  
3. Project Settings → API → copia:
   - Project URL  
   - `anon` `public` key  

### 2. Auth
En Authentication → Providers, deja Email habilitado.

### 3. Vercel
1. Importa el proyecto  
2. Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL` = tu URL  
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = tu anon key  
3. Deploy  

### 4. Dominio (opcional)
Vercel → Domains → `arena.tudominio.com` si ya tienes dominio.

## Límites free
- Vercel Hobby: suficiente para tráfico de concursos normales.  
- Supabase Free: ~500 MB DB; si creces mucho, upgrade.  

## Nota
Hoy la UI funciona en **modo demo local**. El schema SQL ya está listo; el siguiente paso de producción es conectar las pantallas al cliente Supabase (mismas tablas) usando esas variables de entorno.
