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

commit;
