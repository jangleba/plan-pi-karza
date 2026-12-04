-- Stan silnika ćwiczeń: sprzęt, potwierdzone umiejętności, preferencje i historia wykonania (jeden dokument na użytkownika).
-- To dane o treningu, więc zapis wymaga aktualnej zgody na synchronizację danych zdrowotnych (jak weight_log); wycofanie zgody usuwa je z chmury.
create table public.exercise_state (
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint exercise_state_shape check (jsonb_typeof(data) = 'object' and data ? 'v' and pg_column_size(data) < 2000000)
);
alter table public.exercise_state enable row level security;
create policy "own exercise state select" on public.exercise_state for select using (auth.uid() = user_id);
create policy "own exercise state delete" on public.exercise_state for delete using (auth.uid() = user_id);
create policy "own exercise state insert" on public.exercise_state for insert with check (auth.uid() = user_id and public.has_consent('health_sync'));
create policy "own exercise state update" on public.exercise_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id and public.has_consent('health_sync'));

-- Wycofanie zgody usuwa także ten stan.
create or replace function public.record_consent(p_purpose text, p_action text, p_version text) returns void
language plpgsql set search_path = public as
$$
begin
  insert into public.consent_events (user_id, purpose, action, doc_version) values (auth.uid(), p_purpose, p_action, p_version);
  if p_action = 'withdraw' and p_purpose = 'health_sync' then
    delete from public.check_ins where user_id = auth.uid();
    delete from public.weight_log where user_id = auth.uid();
    delete from public.mas_tests where user_id = auth.uid();
    delete from public.exercise_state where user_id = auth.uid();
  end if;
end
$$;

-- Eksport i usunięcie konta obejmują także ten stan.
create or replace function public.export_my_data() returns jsonb
language plpgsql security invoker set search_path = public as
$$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'wymagane zalogowanie'; end if;
  return jsonb_build_object(
    'exportedAt', now(),
    'profile', (select to_jsonb(p) - 'user_id' from public.profiles p where p.user_id = u),
    'masTests', coalesce((select jsonb_agg(to_jsonb(m) - 'user_id') from public.mas_tests m where m.user_id = u), '[]'),
    'weightLog', coalesce((select jsonb_agg(to_jsonb(w) - 'user_id') from public.weight_log w where w.user_id = u), '[]'),
    'checkIns', coalesce((select jsonb_agg(to_jsonb(c) - 'user_id') from public.check_ins c where c.user_id = u), '[]'),
    'exerciseState', (select jsonb_build_object('data', x.data, 'updatedAt', x.updated_at) from public.exercise_state x where x.user_id = u),
    'englishProgress', coalesce((select jsonb_agg(jsonb_build_object('item', e.item, 'data', e.data, 'updatedAt', e.updated_at) order by e.item) from public.english_progress e where e.user_id = u), '[]'),
    'ageDeclarations', coalesce((select jsonb_agg(to_jsonb(a) - 'user_id') from public.age_declarations a where a.user_id = u), '[]'),
    'agreements', coalesce((select jsonb_agg(to_jsonb(g) - 'user_id') from public.agreement_events g where g.user_id = u), '[]'),
    'consents', coalesce((select jsonb_agg(to_jsonb(c) - 'user_id') from public.consent_events c where c.user_id = u), '[]'),
    'guardianConfirmations', coalesce((select jsonb_agg(jsonb_build_object('contractVersion', contract_version, 'status', status, 'requestedAt', requested_at,
                                                                           'expiresAt', expires_at, 'confirmedAt', confirmed_at, 'revokedAt', revoked_at))
                                       from public.guardian_confirmations where user_id = u), '[]'),
    'paidAccess', (select to_jsonb(p) - 'user_id' from public.paid_access p where p.user_id = u));
end
$$;

create or replace function public.erase_user_data(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as
$$
declare counts jsonb := '{}'; n integer; t text; lid uuid;
begin
  insert into public.account_deletion_log (user_hash, status) values (public.sha256_hex(p_user::text), 'started') returning id into lid;
  foreach t in array array['exercise_state', 'english_progress', 'paid_access', 'guardian_confirmations', 'consent_events', 'agreement_events', 'age_declarations', 'check_ins', 'weight_log', 'mas_tests', 'profiles'] loop
    execute format('delete from public.%I where user_id = $1', t) using p_user;
    get diagnostics n = row_count;
    counts := counts || jsonb_build_object(t, n);
  end loop;
  update public.account_deletion_log set status = 'data_erased', steps = counts where id = lid;
  return jsonb_build_object('logId', lid, 'deleted', counts);
end
$$;
