-- Esquema núcleo del CRM. Las 7 tablas son iguales para todos los rubros:
-- lo que cambia por negocio (nombres, etapas, campos extra) vive en crm.config.ts
-- y los campos extra se guardan en la columna jsonb "extra".

create extension if not exists pgcrypto;

create table if not exists equipo (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  rol text not null default 'cierre' check (rol in ('cierre','prospeccion','seguimiento','admin')),
  email text unique,
  telefono text,
  activo boolean not null default true,
  clave_hash text,
  extra jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists catalogo (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  precio numeric(14,2),
  activo boolean not null default true,
  descripcion text,
  extra jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  etapa text not null,
  email text,
  telefono text,
  fuente text,
  interes smallint check (interes between 0 and 5),
  catalogo_id uuid references catalogo(id) on delete set null,
  responsable_id uuid references equipo(id) on delete set null,
  ultimo_contacto date,
  notas text,
  extra jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists clientes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  estado text,
  progreso smallint not null default 0 check (progreso between 0 and 100),
  email text,
  telefono text,
  catalogo_id uuid references catalogo(id) on delete set null,
  responsable_id uuid references equipo(id) on delete set null,
  lead_id uuid references leads(id) on delete set null,
  fecha_inicio date,
  notas text,
  extra jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists citas (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  inicio timestamptz not null,
  duracion_min integer not null default 45,
  estado text not null default 'Agendada',
  resultado text,
  lead_id uuid references leads(id) on delete set null,
  cliente_id uuid references clientes(id) on delete set null,
  responsable_id uuid references equipo(id) on delete set null,
  link text,
  notas text,
  extra jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists ventas (
  id uuid primary key default gen_random_uuid(),
  concepto text not null,
  monto numeric(14,2) not null check (monto >= 0),
  cuotas integer not null default 1,
  estado text not null default 'Activa',
  fecha date not null default current_date,
  cliente_id uuid references clientes(id) on delete set null,
  catalogo_id uuid references catalogo(id) on delete set null,
  responsable_id uuid references equipo(id) on delete set null,
  notas text,
  extra jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists pagos (
  id uuid primary key default gen_random_uuid(),
  concepto text not null,
  monto numeric(14,2) not null check (monto >= 0),
  vencimiento date not null,
  estado text not null default 'Pendiente',
  fecha_pago date,
  metodo text,
  numero integer,
  venta_id uuid references ventas(id) on delete cascade,
  extra jsonb not null default '{}'::jsonb,
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create table if not exists adjuntos (
  id uuid primary key default gen_random_uuid(),
  tabla text not null,
  registro_id uuid not null,
  nombre text not null,
  tipo text not null,
  tamano integer not null,
  datos bytea not null,
  creado timestamptz not null default now()
);
create index if not exists adjuntos_registro on adjuntos (tabla, registro_id);

create table if not exists actividad (
  id bigserial primary key,
  fecha timestamptz not null default now(),
  tabla text not null,
  registro_id uuid not null,
  operacion text not null check (operacion in ('crear','editar','eliminar')),
  campos text[] not null default '{}',
  origen text not null default 'externo' check (origen in ('sistema','externo','agente','whatsapp')),
  usuario_id uuid,
  resumen text
);
create index if not exists actividad_fecha on actividad (fecha desc);

create index if not exists leads_etapa on leads (etapa);
create index if not exists citas_inicio on citas (inicio);
create index if not exists pagos_venc on pagos (vencimiento) where estado = 'Pendiente';

-- Tiempo real: cada cambio en una tabla núcleo deja un registro en "actividad" y avisa por
-- NOTIFY a todas las pestañas abiertas. Funciona también cuando alguien edita directo en la
-- consola de Neon: en ese caso el origen queda como "externo".
-- La aplicación marca sus escrituras con: set local crm.origen = 'sistema'.
create or replace function crm_registrar_cambio() returns trigger language plpgsql as $$
declare
  v_origen text := coalesce(nullif(current_setting('crm.origen', true), ''), 'externo');
  v_usuario uuid := nullif(current_setting('crm.usuario', true), '')::uuid;
  v_op text;
  v_id uuid;
  v_campos text[] := '{}';
  v_viejo jsonb;
  v_nuevo jsonb;
  v_act bigint;
begin
  if tg_op = 'INSERT' then
    v_op := 'crear'; v_id := new.id;
  elsif tg_op = 'UPDATE' then
    v_op := 'editar'; v_id := new.id;
    v_viejo := to_jsonb(old) - 'actualizado' - 'clave_hash';
    v_nuevo := to_jsonb(new) - 'actualizado' - 'clave_hash';
    select coalesce(array_agg(k), '{}') into v_campos
      from jsonb_object_keys(v_nuevo) k
      where v_nuevo -> k is distinct from v_viejo -> k;
    if array_length(v_campos, 1) is null then return new; end if;
  else
    v_op := 'eliminar'; v_id := old.id;
  end if;

  insert into actividad (tabla, registro_id, operacion, campos, origen, usuario_id)
    values (tg_table_name, v_id, v_op, v_campos, v_origen, v_usuario)
    returning id into v_act;

  perform pg_notify('crm_cambios', json_build_object(
    'tabla', tg_table_name, 'id', v_id, 'op', v_op, 'actividad', v_act
  )::text);

  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create or replace function crm_tocar_actualizado() returns trigger language plpgsql as $$
begin
  new.actualizado := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['equipo','catalogo','leads','clientes','citas','ventas','pagos'] loop
    execute format('drop trigger if exists %I_cambios on %I', t, t);
    execute format('create trigger %I_cambios after insert or update or delete on %I for each row execute function crm_registrar_cambio()', t, t);
    execute format('drop trigger if exists %I_actualizado on %I', t, t);
    execute format('create trigger %I_actualizado before update on %I for each row execute function crm_tocar_actualizado()', t, t);
  end loop;
end $$;
