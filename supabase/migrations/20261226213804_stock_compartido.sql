-- Stock, promos y pedidos compartidos de Cotizando Pilchas.
-- Compradores (anon): leen prendas y promos activas, y crean pedidos solo con crear_pedido().
-- Equipo (usuarios anotados en public.staff): maneja todo desde el panel.

create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.products (
  id text primary key,
  status text not null default 'disponible' check (status in ('disponible', 'reservado', 'vendido')),
  data jsonb not null check (jsonb_typeof(data) = 'object' and (data ->> 'priceArs')::numeric >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index products_sku on public.products ((data ->> 'sku'));

create table public.banners (
  id text primary key,
  active boolean not null default true,
  position integer not null default 0,
  data jsonb not null
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null,
  status text not null default 'pendiente' check (status in ('pendiente', 'confirmado', 'entregado')),
  items jsonb not null,
  total_ars numeric not null,
  customer jsonb not null,
  created_at timestamptz not null default now()
);
create index orders_created_at on public.orders (created_at desc);

-- Permisos: primero se saca todo, después se da lo justo.
revoke all on public.staff, public.products, public.banners, public.orders from anon, authenticated;
grant select on public.products, public.banners to anon;
grant select on public.staff to authenticated;
grant select, insert, update, delete on public.products, public.banners, public.orders to authenticated;

alter table public.staff enable row level security;
alter table public.products enable row level security;
alter table public.banners enable row level security;
alter table public.orders enable row level security;

create policy "cada uno ve si es del equipo" on public.staff
  for select to authenticated using (user_id = (select auth.uid()));

create policy "todos ven las prendas" on public.products
  for select to anon, authenticated using (true);
create policy "el equipo maneja las prendas" on public.products
  for all to authenticated
  using (exists (select 1 from public.staff where user_id = (select auth.uid())))
  with check (exists (select 1 from public.staff where user_id = (select auth.uid())));

create policy "todos ven las promos activas" on public.banners
  for select to anon, authenticated using (active);
create policy "el equipo maneja las promos" on public.banners
  for all to authenticated
  using (exists (select 1 from public.staff where user_id = (select auth.uid())))
  with check (exists (select 1 from public.staff where user_id = (select auth.uid())));

create policy "solo el equipo ve y maneja los pedidos" on public.orders
  for all to authenticated
  using (exists (select 1 from public.staff where user_id = (select auth.uid())))
  with check (exists (select 1 from public.staff where user_id = (select auth.uid())));

-- Pedido: reserva todas las prendas o ninguna. Necesita saltear RLS porque el comprador
-- no puede escribir en las tablas; por eso vive en un esquema que la API no publica.
create schema private;
revoke all on schema private from public;
create sequence private.numero_pedido start 1001;

create function private.crear_pedido(p_ids text[], p_total numeric, p_cliente jsonb)
returns public.orders
language plpgsql security definer set search_path = ''
as $$
declare
  ids text[] := array(select distinct x from unnest(p_ids) x where x is not null);
  n integer := cardinality(ids);
  libres integer;
  total numeric;
  prendas jsonb;
  pedido public.orders;
begin
  if n = 0 or n > 20 then
    raise exception 'pedido_invalido';
  end if;
  if p_cliente is null or jsonb_typeof(p_cliente) <> 'object' or length(p_cliente::text) > 4000
     or length(trim(coalesce(p_cliente ->> 'fullName', ''))) = 0
     or length(regexp_replace(coalesce(p_cliente ->> 'phoneWhatsapp', ''), '\D', '', 'g')) < 6
     or coalesce(p_cliente ->> 'shippingMethod', '') not in ('retiro_olavarria', 'correo_argentino', 'andreani_sucursal', 'andreani_domicilio')
     or coalesce(p_cliente ->> 'paymentPreference', '') not in ('whatsapp_coordinar', 'transferencia_completa', 'reserva_sena_50', 'mercadopago')
     -- Todo texto: un número u objeto en un dato del cliente rompería el panel.
     or exists (select 1 from jsonb_each(p_cliente) e where jsonb_typeof(e.value) not in ('string', 'null')) then
    raise exception 'datos_invalidos';
  end if;

  -- El candado hace esperar a otro pedido por la misma prenda; el orden evita bloqueos cruzados.
  perform 1 from public.products where id = any (ids) order by id for update;

  select count(*) filter (where p.status = 'disponible'),
         sum((p.data ->> 'priceArs')::numeric),
         jsonb_agg(p.data || jsonb_build_object('id', p.id, 'status', 'reservado') order by array_position(p_ids, p.id))
    into libres, total, prendas
    from public.products p where p.id = any (ids);

  if libres <> n then
    raise exception 'prenda_no_disponible';
  end if;
  -- Precio 0 es "a consultar": eso se vende por WhatsApp.
  if exists (select 1 from public.products where id = any (ids) and (data ->> 'priceArs')::numeric <= 0) then
    raise exception 'pedido_invalido';
  end if;
  if total is distinct from p_total then
    raise exception 'precio_cambiado';
  end if;

  update public.products set status = 'reservado', updated_at = now() where id = any (ids);
  insert into public.orders (order_number, items, total_ars, customer)
    values ('CP-' || nextval('private.numero_pedido'), prendas, total, p_cliente)
    returning * into pedido;
  return pedido;
end $$;

create function public.crear_pedido(p_ids text[], p_total numeric, p_cliente jsonb)
returns public.orders
language sql security invoker set search_path = ''
as $$ select private.crear_pedido(p_ids, p_total, p_cliente) $$;

revoke execute on function private.crear_pedido, public.crear_pedido from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.crear_pedido, public.crear_pedido to anon, authenticated;

-- Fotos de las prendas: se ven por enlace público, solo el equipo las sube.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('prendas', 'prendas', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
  on conflict (id) do nothing;
create policy "el equipo sube fotos de prendas" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'prendas' and exists (select 1 from public.staff where user_id = (select auth.uid())));

-- Los cambios llegan solos a las tiendas y paneles abiertos.
alter publication supabase_realtime add table public.products, public.orders;
