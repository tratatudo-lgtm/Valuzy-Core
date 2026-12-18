begin;
create table valuzy_core.suppliers (
 id uuid primary key default gen_random_uuid(),
 supplier_number varchar(32) not null check(btrim(supplier_number)<>''),
 name varchar(160) not null check(btrim(name)<>''),
 kind text check(kind in ('person','company')),
 nif varchar(32), phone varchar(40), email varchar(254),
 address varchar(200), city varchar(100), postal_code varchar(20), postal_city varchar(100),
 country char(2) check(country ~ '^[A-Z]{2}$'), zone varchar(100),
 payment_terms varchar(80), discount_pct numeric(5,2) check(discount_pct between 0 and 100),
 notes varchar(4000), version integer not null default 1, status text not null default 'active' check(status in ('active','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 created_by uuid not null references valuzy_core.users(id), updated_by uuid not null references valuzy_core.users(id)
);
create unique index suppliers_number_unique on valuzy_core.suppliers(lower(supplier_number));
create table valuzy_core.inventory_items (
 id uuid primary key default gen_random_uuid(),
 reference varchar(128) not null check(btrim(reference)<>''),
 product varchar(500) not null check(btrim(product)<>''),
 unit varchar(20) not null check(btrim(unit)<>''),
 location varchar(160), notes varchar(4000),
 version integer not null default 1, status text not null default 'active' check(status in ('active','archived')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 created_by uuid not null references valuzy_core.users(id), updated_by uuid not null references valuzy_core.users(id)
);
create index inventory_reference_idx on valuzy_core.inventory_items(reference);
create table valuzy_core.inventory_snapshots (
 id uuid primary key default gen_random_uuid(),
 item_id uuid not null references valuzy_core.inventory_items(id),
 as_of date not null, quantity numeric(18,3) not null,
 unit varchar(20) not null, location varchar(160),
 pcm_total_cents bigint not null, pcu_total_cents bigint not null,
 source_document text not null, source_line integer not null check(source_line>0),
 notes varchar(4000), unique(source_document,as_of,source_line),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 created_by uuid not null references valuzy_core.users(id), updated_by uuid not null references valuzy_core.users(id)
);
create index inventory_snapshot_item_idx on valuzy_core.inventory_snapshots(item_id,as_of desc);
alter table valuzy_core.suppliers enable row level security;
alter table valuzy_core.inventory_items enable row level security;
alter table valuzy_core.inventory_snapshots enable row level security;

grant select,insert(supplier_number,name,kind,nif,phone,email,address,city,postal_code,postal_city,country,zone,payment_terms,discount_pct,notes,created_by,updated_by) on valuzy_core.suppliers to valuzy_app;
create policy suppliers_read on valuzy_core.suppliers for select to valuzy_app using (exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner'))));
create policy suppliers_add on valuzy_core.suppliers for insert to valuzy_app with check (
  created_by=updated_by and created_by::text=current_setting('valuzy_core.business_actor',true)
  and exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner'))));
grant update(supplier_number,name,kind,nif,phone,email,address,city,postal_code,postal_city,country,zone,payment_terms,discount_pct,notes,version,updated_at,updated_by) on valuzy_core.suppliers to valuzy_app;
create policy suppliers_edit on valuzy_core.suppliers for update to valuzy_app using (exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner'))))
 with check(updated_by::text=current_setting('valuzy_core.business_actor',true) and exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner'))));

grant select,insert(reference,product,unit,location,notes,created_by,updated_by) on valuzy_core.inventory_items to valuzy_app;
create policy inventory_items_read on valuzy_core.inventory_items for select to valuzy_app using (exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner') or exists(select 1 from valuzy_core.user_permissions p where p.user_id=u.id and p.module='inventory' and p.can_view and p.can_view))));
create policy inventory_items_add on valuzy_core.inventory_items for insert to valuzy_app with check (
  created_by=updated_by and created_by::text=current_setting('valuzy_core.business_actor',true)
  and exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner') or exists(select 1 from valuzy_core.user_permissions p where p.user_id=u.id and p.module='inventory' and p.can_view and p.can_create))));
grant update(reference,product,unit,location,notes,version,updated_at,updated_by) on valuzy_core.inventory_items to valuzy_app;
create policy inventory_items_edit on valuzy_core.inventory_items for update to valuzy_app using (exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner') or exists(select 1 from valuzy_core.user_permissions p where p.user_id=u.id and p.module='inventory' and p.can_view and p.can_edit))))
 with check(updated_by::text=current_setting('valuzy_core.business_actor',true) and exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner') or exists(select 1 from valuzy_core.user_permissions p where p.user_id=u.id and p.module='inventory' and p.can_view and p.can_edit))));

grant select,insert(item_id,as_of,quantity,unit,location,pcm_total_cents,pcu_total_cents,source_document,source_line,notes,created_by,updated_by) on valuzy_core.inventory_snapshots to valuzy_app;
create policy inventory_snapshots_read on valuzy_core.inventory_snapshots for select to valuzy_app using (exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner') or exists(select 1 from valuzy_core.user_permissions p where p.user_id=u.id and p.module='inventory' and p.can_view and p.can_view))));
create policy inventory_snapshots_add on valuzy_core.inventory_snapshots for insert to valuzy_app with check (
  created_by=updated_by and created_by::text=current_setting('valuzy_core.business_actor',true)
  and exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner') or exists(select 1 from valuzy_core.user_permissions p where p.user_id=u.id and p.module='inventory' and p.can_view and p.can_view))) and (exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner') or exists(select 1 from valuzy_core.user_permissions p where p.user_id=u.id and p.module='inventory' and p.can_view and p.can_create))) or exists(select 1 from valuzy_core.users u where u.id::text=current_setting('valuzy_core.business_actor',true)
  and u.status='active' and not u.must_change_password and (u.role in ('developer','admin','owner') or exists(select 1 from valuzy_core.user_permissions p where p.user_id=u.id and p.module='inventory' and p.can_view and p.can_edit)))));
commit;
