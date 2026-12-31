-- Run once in a dedicated Supabase project. No application secrets in this file.
begin;
create schema if not exists camp_private;
revoke all on schema camp_private from public, anon, authenticated, service_role;
create table if not exists camp_private.meta (
  id boolean primary key default true check (id),
  revision bigint not null default 0,
  source_id text,
  file_count bigint not null default 0,
  ready boolean not null default false
);
insert into camp_private.meta (id) values (true) on conflict do nothing;
create table if not exists camp_private.files (
  name text collate "C" primary key,
  payload text not null,
  checksum text not null check (checksum ~ '^[0-9a-f]{64}$'),
  saved_at bigint not null,
  check (name in ('accounts.json','leaderboard.json','lbcfg.json','mvp.json','market.json',
    'mail.json','guild.json','stats.json','names.json','chatlog.json')
    or name ~ '^saves/[a-z0-9][a-z0-9_]{2,19}[.]json([.]bak)?$')
);
alter table camp_private.meta enable row level security;
alter table camp_private.files enable row level security;
revoke all on camp_private.meta, camp_private.files from public, anon, authenticated, service_role;

-- One RPC per transaction. The caller must supply the exact revision it read.
-- A stale server cannot overwrite a newer server during a rolling deploy.
create or replace function public.camp_storage_v1(request jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  op text := request->>'op';
  state camp_private.meta%rowtype;
  result jsonb;
  row_data jsonb;
  file_key text;
  delta integer;
begin
  select * into strict state from camp_private.meta where id for update;
  if op = 'info' then
    return jsonb_build_object('ready',state.ready,'rev',state.revision,'source',state.source_id,
      'total',state.file_count);
  end if;
  if state.revision is distinct from (request->>'rev')::bigint then
    raise exception 'camp revision conflict' using errcode='40001';
  end if;
  if op = 'page' then
    select coalesce(jsonb_agg(to_jsonb(r) order by r.name),'[]'::jsonb) into result
      from (select * from camp_private.files where name > coalesce(request->>'after','') collate "C"
            order by name limit 24) r;
    return result;
  end if;
  if op in ('stage','publish') then
    if state.ready or coalesce(request->>'source','') !~ '^[0-9a-f]{64}$'
        or (state.source_id is not null and state.source_id <> request->>'source') then
      raise exception 'cannot replace this dataset';
    end if;
    state.source_id := request->>'source';
    if op = 'publish' then
      if (select count(*) from camp_private.files) is distinct from (request->>'total')::bigint
        or not exists(select 1 from camp_private.files where name='accounts.json') then
        raise exception 'incomplete migration';
      end if;
      state.ready := true;
    end if;
  elsif op is null or op not in ('claim','write') or not state.ready then
    raise exception 'storage not initialized or unknown operation';
  end if;
  if op in ('stage','write') then
    if jsonb_typeof(request->'rows') is distinct from 'array' then raise exception 'bad batch'; end if;
    for row_data in select value from jsonb_array_elements(request->'rows') loop
      file_key := row_data->>'name';
      if row_data->>'remove' = 'true' then
        if op <> 'write' or file_key not like 'saves/%' then raise exception 'invalid removal'; end if;
        delete from camp_private.files where name=file_key;
        get diagnostics delta = row_count;
        state.file_count := state.file_count - delta;
      else
        if not exists (select 1 from camp_private.files where name=file_key) then
          state.file_count := state.file_count + 1;
        end if;
        insert into camp_private.files (name,payload,checksum,saved_at)
          values (file_key,row_data->>'payload',row_data->>'checksum',(row_data->>'saved_at')::bigint)
        on conflict (name) do update set payload=excluded.payload, checksum=excluded.checksum, saved_at=excluded.saved_at;
      end if;
    end loop;
  end if;
  update camp_private.meta set revision=revision+1, file_count=state.file_count, source_id=state.source_id, ready=state.ready where id
    returning revision into state.revision;
  return jsonb_build_object('rev',state.revision);
end
$$;
revoke all on function public.camp_storage_v1(jsonb) from public, anon, authenticated;
grant execute on function public.camp_storage_v1(jsonb) to service_role;
notify pgrst, 'reload schema';
commit;
