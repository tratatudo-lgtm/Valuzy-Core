#!/usr/bin/env bash
# Ensaio local. Cria cluster próprio, sem TCP, só com dados fictícios.
set -euo pipefail
cd "$(dirname "$0")/../.."
bin=${PG_BINDIR:-$(pg_config --bindir)}
for cmd in initdb pg_ctl pg_isready createdb psql pg_dump pg_restore; do test -x "$bin/$cmd"; done
scratch=$(mktemp -d)
cleanup(){
 if "$bin/pg_ctl" -D "$scratch/data" status > "$scratch/status.log"; then
  "$bin/pg_ctl" -D "$scratch/data" -m fast -w stop
 fi
 rm -rf -- "$scratch"
}
trap cleanup EXIT
unset PGHOSTADDR PGSERVICE PGDATABASE PGOPTIONS PGPASSWORD PGREQUIREAUTH
export PGHOST="$scratch" PGUSER=postgres PGPORT=5432
start(){ "$bin/pg_ctl" -D "$scratch/data" -l "$scratch/server.log" -o "-h '' -k $scratch" -w start; }
sql(){ "$bin/psql" -X -q -v ON_ERROR_STOP=1 "$@"; }
"$bin/initdb" -D "$scratch/data" -A trust -U postgres --no-locale -E UTF8 > "$scratch/init.log"
start
sql -d postgres -c 'create role anon; create role authenticated; create role service_role;'
"$bin/createdb" valuzy_test_source
"$bin/createdb" valuzy_test_recovered
for migration in supabase/migrations/00{01..22}_*.sql; do sql -d valuzy_test_source -f "$migration"; done
sql -d valuzy_test_source -f supabase/tests/0023-recovery-fixture.sql
before="select to_jsonb(w)-'snapshot', w.snapshot||'{\"operationalNotes\":null}'::jsonb,
 (select jsonb_agg(to_jsonb(a) order by a.id) from valuzy_core.audit_log a) from valuzy_core.work_orders w"
after="select to_jsonb(w)-'snapshot',(w.snapshot-'contact'-'lines')||jsonb_build_object('pricing',s.pricing,'lines',s.lines),
 (select jsonb_agg(to_jsonb(a) order by a.id) from valuzy_core.audit_log a) from valuzy_core.work_orders w
 join valuzy_core.work_order_sales s on s.work_order_id=w.id"
sql -At -d valuzy_test_source -c "$before" > "$scratch/before"
sql -d valuzy_test_source -f supabase/migrations/0023_technician_commercial_boundary.sql
sql -At -d valuzy_test_source -c "$after" > "$scratch/after"
cmp -s "$scratch/before" "$scratch/after" || { echo 'A atualização alterou dados da ordem ou auditoria.' >&2; exit 1; }
sql -d valuzy_test_source -v restored=false -f supabase/tests/0023-recovery-assert.sql
"$bin/pg_dump" -Fc -n valuzy_core -f "$scratch/post0023.dump" valuzy_test_source
snapshot(){
 "$bin/pg_dump" --data-only --inserts -n valuzy_core "$1" |
  LC_ALL=C grep -E '^(INSERT INTO |SELECT pg_catalog\.setval)' | LC_ALL=C sort
}
snapshot valuzy_test_source > "$scratch/post0023.rows"
# Falha depois do commit e de uma gravação posterior. A aplicação fica fora de serviço.
"$bin/pg_ctl" -D "$scratch/data" -m immediate -w stop
if "$bin/pg_isready" -q -d valuzy_test_source; then echo 'Falha simulada não confirmada.' >&2; exit 1; fi
start
"$bin/pg_restore" --exit-on-error --single-transaction -d valuzy_test_recovered "$scratch/post0023.dump"
sql -d valuzy_test_recovered -f supabase/migrations/0024_technical_work_order_projection.sql
snapshot valuzy_test_recovered > "$scratch/recovered.rows"
cmp -s "$scratch/post0023.rows" "$scratch/recovered.rows" || { echo 'O restauro alterou dados.' >&2; exit 1; }
sql -d valuzy_test_recovered -v restored=true -f supabase/tests/0023-recovery-assert.sql
echo '0022 → 0023: ordem, valores e auditoria preservados. Falha pós-commit verificada.'
echo '0023 → restauro isolado → 0024: registos e sequências iguais; perfis Técnico e Gestão validados.'
