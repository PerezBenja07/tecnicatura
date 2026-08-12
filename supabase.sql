-- ============================================================
-- APP: Tecnicatura en Gestión y Mantenimiento Industrial
-- Pegar TODO esto en: Supabase Dashboard > SQL Editor > New query > Run
-- El script es idempotente: se puede volver a ejecutar sin errores.
-- ============================================================

-- ============================================================
-- PARTE 0: LIMPIEZA DE TABLAS VIEJAS
-- En este proyecto ya existían tablas con un esquema viejo
-- (columnas como profsor/color en materias y tipo/url en archivos).
-- Se borran para recrearlas con el esquema correcto.
-- El orden importa: primero las que dependen de materias.
-- ============================================================

drop table if exists public.archivos;
drop table if exists public.tareas;
-- Tablas viejas de un esquema anterior que aún dependen de materias
-- (claves foráneas y políticas RLS). Se borran para poder recrear todo.
drop table if exists public.temas cascade;
drop table if exists public.trabajos cascade;
drop table if exists public.evaluaciones cascade;
drop table if exists public.asistencias cascade;
drop table if exists public.materias;

-- ============================================================
-- PARTE 1: TABLAS (cada usuario ve solo SUS datos)
-- ============================================================

-- Materias de la carrera
create table if not exists public.materias (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  nombre text not null,
  cuatrimestre integer,
  estado text not null default 'Cursando' check (estado in ('Cursando', 'Regular', 'Aprobada')),
  created_at timestamptz not null default now()
);

-- Tareas de cada materia
create table if not exists public.tareas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  materia_id uuid not null references public.materias (id) on delete cascade,
  titulo text not null,
  fecha_limite date,
  completada boolean not null default false,
  created_at timestamptz not null default now()
);

-- Archivos multimedia de cada materia (url_supabase guarda la ruta en el bucket)
create table if not exists public.archivos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  materia_id uuid not null references public.materias (id) on delete cascade,
  nombre_archivo text not null,
  tipo_archivo text not null check (tipo_archivo in ('imagen', 'video', 'pdf')),
  url_supabase text not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- PARTE 2: SEGURIDAD (RLS) — cada usuario ve y modifica SOLO lo suyo
-- ============================================================

-- ---------- materias ----------
alter table public.materias enable row level security;

drop policy if exists "Materias: ver propias" on public.materias;
create policy "Materias: ver propias" on public.materias for select
  using (auth.uid() = user_id);

drop policy if exists "Materias: insertar propias" on public.materias;
create policy "Materias: insertar propias" on public.materias for insert
  with check (auth.uid() = user_id);

drop policy if exists "Materias: actualizar propias" on public.materias;
create policy "Materias: actualizar propias" on public.materias for update
  using (auth.uid() = user_id);

drop policy if exists "Materias: eliminar propias" on public.materias;
create policy "Materias: eliminar propias" on public.materias for delete
  using (auth.uid() = user_id);

-- ---------- tareas ----------
alter table public.tareas enable row level security;

drop policy if exists "Tareas: ver propias" on public.tareas;
create policy "Tareas: ver propias" on public.tareas for select
  using (auth.uid() = user_id);

drop policy if exists "Tareas: insertar propias" on public.tareas;
create policy "Tareas: insertar propias" on public.tareas for insert
  with check (auth.uid() = user_id);

drop policy if exists "Tareas: actualizar propias" on public.tareas;
create policy "Tareas: actualizar propias" on public.tareas for update
  using (auth.uid() = user_id);

drop policy if exists "Tareas: eliminar propias" on public.tareas;
create policy "Tareas: eliminar propias" on public.tareas for delete
  using (auth.uid() = user_id);

-- ---------- archivos ----------
alter table public.archivos enable row level security;

drop policy if exists "Archivos: ver propios" on public.archivos;
create policy "Archivos: ver propios" on public.archivos for select
  using (auth.uid() = user_id);

drop policy if exists "Archivos: insertar propios" on public.archivos;
create policy "Archivos: insertar propios" on public.archivos for insert
  with check (auth.uid() = user_id);

drop policy if exists "Archivos: actualizar propios" on public.archivos;
create policy "Archivos: actualizar propios" on public.archivos for update
  using (auth.uid() = user_id);

drop policy if exists "Archivos: eliminar propios" on public.archivos;
create policy "Archivos: eliminar propios" on public.archivos for delete
  using (auth.uid() = user_id);

-- ============================================================
-- PARTE 3: STORAGE (bucket PRIVADO para material de estudio)
-- Ruta de los archivos:  materia_id/nombre_archivo
-- Solo se puede subir/ver/borrar en carpetas de materias propias.
-- ============================================================

insert into storage.buckets (id, name, public)
values ('material-estudio', 'material-estudio', false)
on conflict (id) do nothing;

drop policy if exists "Storage: subir a materias propias" on storage.objects;
create policy "Storage: subir a materias propias"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'material-estudio'
    and exists (
      select 1 from public.materias m
      where m.id = (storage.foldername(name))[1]::uuid
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "Storage: ver archivos de materias propias" on storage.objects;
create policy "Storage: ver archivos de materias propias"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'material-estudio'
    and exists (
      select 1 from public.materias m
      where m.id = (storage.foldername(name))[1]::uuid
        and m.user_id = auth.uid()
    )
  );

drop policy if exists "Storage: borrar archivos de materias propias" on storage.objects;
create policy "Storage: borrar archivos de materias propias"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'material-estudio'
    and exists (
      select 1 from public.materias m
      where m.id = (storage.foldername(name))[1]::uuid
        and m.user_id = auth.uid()
    )
  );

-- ============================================================
-- PARTE 4 (IMPORTANTE): recargar el caché del esquema
-- Si Supabase guardó en caché la estructura vieja de las tablas
-- y te da error tipo "Could not find the 'materia_id' column...",
-- este comando lo arregla.
-- ============================================================
notify pgrst, 'reload schema';
