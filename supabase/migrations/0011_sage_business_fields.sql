begin;
alter table valuzy_core.clients
 add column client_number varchar(32),
 add column postal_city varchar(100),
 add column zone varchar(100),
 add column payment_terms varchar(80),
 add column discount_pct numeric(5,2) check(discount_pct between 0 and 100),
 add column notes varchar(4000);
create unique index clients_number_unique on valuzy_core.clients(lower(client_number)) where client_number is not null;
grant insert(client_number,postal_city,zone,payment_terms,discount_pct,notes),
 update(client_number,postal_city,zone,payment_terms,discount_pct,notes)
 on valuzy_core.clients to valuzy_app;

create table valuzy_core.suppliers (
 id uuid primary key default gen_random_uuid(),
 supplier_number varchar(32) not null check(btrim(supplier_number)<>''),
 name varchar(160) not null check(btrim(name)<>''),
 kind text check(kind in ('person','company')),
 nif varchar(32), phone varchar(40), email varchar(254),
 address varchar(200), city varchar(100), postal_code varchar(20), postal_city varchar(100),
 country char(2) check(country ~ '^[A-Z]{2}$'), zone varchar(100),
 payment_terms varchar(80), discount_pct numeric(5,2) check(discount_pct between 0 and 100),
 notes varchar(4000), status text not null default 'active' check(status in ('active','archived')),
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
 status text not null default 'active' check(status in ('active','archived')),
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
revoke all on valuzy_core.suppliers,valuzy_core.inventory_items,valuzy_core.inventory_snapshots
 from public,anon,authenticated,service_role,valuzy_app;
commit;
