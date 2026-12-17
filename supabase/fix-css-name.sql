-- Corregir título CSA* → CSS* en producción
update public.shows
set name = 'Jumping Azkorra Iurreta – CSS*'
where slug = 'jumping-azkorra-iurreta-2026';
