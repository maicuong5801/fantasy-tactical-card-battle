-- Run once in Supabase SQL Editor before enabling mailbox claims.
create table if not exists public.game_mail_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  mail_id text not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, mail_id)
);

alter table public.game_mail_claims enable row level security;
revoke all on public.game_mail_claims from anon, authenticated;
grant all on public.game_mail_claims to service_role;

create or replace function public.claim_game_mail(p_user_id uuid, p_mail_id text, p_reward jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_state jsonb;
  v_gold bigint := greatest(0, coalesce((p_reward->>'gold')::bigint, 0));
  v_items jsonb := case when jsonb_typeof(p_reward->'items') = 'array' then p_reward->'items' else '[]'::jsonb end;
  v_inserted integer;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'service role required';
  end if;
  select coalesce(game_state, '{}'::jsonb) into v_state
    from public.game_accounts where user_id = p_user_id for update;
  if not found then raise exception 'game account not found'; end if;

  -- The game chest is limited to three unequipped items. Check capacity before
  -- recording the claim so a full chest never consumes or loses the attachment.
  if jsonb_array_length(case when jsonb_typeof(v_state->'inventory') = 'array' then v_state->'inventory' else '[]'::jsonb end)
     + jsonb_array_length(v_items) > 3 then
    raise exception 'inventory full';
  end if;

  insert into public.game_mail_claims(user_id, mail_id)
    values (p_user_id, p_mail_id)
    on conflict (user_id, mail_id) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return jsonb_build_object('claimed', false);
  end if;

  v_state := jsonb_set(v_state, '{gold}',
    to_jsonb(greatest(0, coalesce(nullif(v_state->>'gold','')::bigint, 0)) + v_gold), true);
  v_state := jsonb_set(v_state, '{inventory}',
    (case when jsonb_typeof(v_state->'inventory') = 'array' then v_state->'inventory' else '[]'::jsonb end) || v_items, true);

  update public.game_accounts
    set game_state = v_state, updated_at = now()
    where user_id = p_user_id;

  return jsonb_build_object('claimed', true, 'game_state', v_state);
end;
$$;

revoke all on function public.claim_game_mail(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.claim_game_mail(uuid, text, jsonb) to service_role;
