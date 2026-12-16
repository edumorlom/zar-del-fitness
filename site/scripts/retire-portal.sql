-- Ejecutar una vez, después de retirar la última réplica que lee las columnas anteriores.
begin;
set local lock_timeout = '5s';
lock table users in access exclusive mode;
do $$
begin
  if not exists (select from portal_migrations where version = 1) then
    raise exception 'Falta la migración inicial';
  end if;
  if exists (select from users u where to_jsonb(u)->>'legacy_last_checkin' is not null
                                  or to_jsonb(u)->>'legacy_last_weight' is not null) then
    raise exception 'Quedan mediciones sin migrar';
  end if;
  if exists (select from users u where not ((to_jsonb(u)->>'role') = any(scopes))) then
    raise exception 'Quedan roles sin verificar';
  end if;
  if to_regclass('cancel_requests') is not null then
    lock table cancel_requests in access exclusive mode;
    if exists (select from cancel_requests) then
      raise exception 'Quedan solicitudes pendientes de revisión';
    end if;
    drop table cancel_requests;
  end if;
end $$;
alter table users drop column if exists role, drop column if exists legacy_last_checkin, drop column if exists legacy_last_weight;
commit;
