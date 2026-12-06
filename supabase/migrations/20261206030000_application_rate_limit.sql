-- Rate limit for public applications. Anyone can call submit_application (anon), so without a cap a script could fill the open Perintis numbers 51-100
-- with fake e-mails. A global cap per kind slows that down (and gives time to notice); real sign-ups from one announcement stay well under it.
create or replace function public.submit_application(p_kind text, p_name text, p_phone text, p_email text, p_business_type text default null::text, p_business_name text default null::text, p_social text default null::text, p_maps text default null::text, p_consent boolean default false, p_hp text default ''::text, p_logo_path text default null::text, p_logo_consent boolean default false, p_terms boolean default false)
 returns json
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare
  ph text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  em text := lower(trim(coalesce(p_email, '')));
  nm text := trim(coalesce(p_name, ''));
  logo text := nullif(trim(coalesce(p_logo_path, '')), '');
  n int; code text; ex public.applications;
begin
  if coalesce(p_hp, '') <> '' then return json_build_object('ok', true); end if;
  if p_kind not in ('beta', 'vendor') then return json_build_object('ok', false, 'error', 'Jenis permohonan tak sah.'); end if;
  if char_length(nm) < 2 then return json_build_object('ok', false, 'error', 'Tulis nama dulu.'); end if;
  if left(ph, 1) = '0' then ph := '6' || ph; end if;
  if char_length(ph) < 10 or char_length(ph) > 13 then return json_build_object('ok', false, 'error', 'Nombor telefon tu macam tak lengkap.'); end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return json_build_object('ok', false, 'error', 'Emel tu macam tak betul.'); end if;
  if not coalesce(p_consent, false) then return json_build_object('ok', false, 'error', 'Tandakan persetujuan PDPA untuk teruskan.'); end if;
  if p_kind = 'vendor' then
    if char_length(trim(coalesce(p_business_type, ''))) < 2 or char_length(trim(coalesce(p_business_name, ''))) < 2 then
      return json_build_object('ok', false, 'error', 'Isi jenis dan nama perniagaan.');
    end if;
    if not coalesce(p_terms, false) then return json_build_object('ok', false, 'error', 'Tandakan bahawa anda faham syarat percubaan.'); end if;
    if logo is not null then
      if logo !~ '^incoming/[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$' then return json_build_object('ok', false, 'error', 'Fail logo tak sah.'); end if;
      if not coalesce(p_logo_consent, false) then return json_build_object('ok', false, 'error', 'Tandakan kebenaran untuk guna logo.'); end if;
    end if;
  end if;

  perform pg_advisory_xact_lock(7001);

  -- existing applicant: report their number/status instead of counting them against the limit
  select * into ex from public.applications where kind = p_kind and (lower(email) = em or phone = ph) limit 1;
  if found then
    return json_build_object('ok', false, 'duplicate', true, 'player_no', ex.player_no,
      'error', case when p_kind = 'beta' then 'Kau dah daftar dulu. Nombor kau #' || lpad(ex.player_no::text, 3, '0') || '. Semak WhatsApp atau emel untuk kod.' else 'Permohonan vendor ni dah kami terima. Kami akan hubungi kalau terpilih.' end);
  end if;

  -- global rate limit per kind: 30 per 10 minutes and 120 per hour
  if (select count(*) from public.applications where kind = p_kind and created_at > now() - interval '10 minutes') >= 30
     or (select count(*) from public.applications where kind = p_kind and created_at > now() - interval '1 hour') >= 120 then
    return json_build_object('ok', false, 'busy', true, 'error', 'Terlalu ramai mohon sekarang. Cuba lagi dalam beberapa minit.');
  end if;

  if p_kind = 'beta' then
    select min(g) into n from generate_series(51, 100) g
      where not exists (select 1 from public.applications a where a.player_no = g)
    and not exists (select 1 from public.players p where p.player_no = g)
      and not exists (select 1 from public.perintis_invites i where i.player_no = g);
    if n is null then
      select g into n from generate_series(2, 50) g
        where not exists (select 1 from public.applications a where a.player_no = g)
    and not exists (select 1 from public.players p where p.player_no = g)
        and not exists (select 1 from public.perintis_invites i where i.player_no = g
          and not (i.title = 'Perintis' and i.claimed_by is null and i.claimed_at is null
    and not exists (select 1 from public.applications a where a.invite_code = i.code)))
        order by g limit 1;
    end if;
    if n is null then return json_build_object('ok', false, 'closed', true, 'error', 'Permohonan Perintis dah cukup.'); end if;
    code := upper(encode(gen_random_bytes(5), 'hex'));
    insert into public.perintis_invites as i (code, player_no, title, note)
      values (code, n, 'Perintis', 'Beta tester: ' || left(nm, 40))
      on conflict (player_no) do update set code = excluded.code, note = excluded.note
      where n between 2 and 50 and i.title = 'Perintis' and i.claimed_by is null and i.claimed_at is null
    and not exists (select 1 from public.applications a where a.invite_code = i.code)
        and not exists (select 1 from public.applications a where a.player_no = n)
        and not exists (select 1 from public.players p where p.player_no = n);
    if not found then
      return json_build_object('ok', false, 'error', 'Nombor Perintis baru diambil. Cuba hantar sekali lagi.');
    end if;
    insert into public.applications (kind, name, phone, email, player_no, invite_code, consent_pdpa)
      values ('beta', left(nm, 80), ph, em, n, code, true);
    return json_build_object('ok', true, 'kind', 'beta', 'player_no', n, 'code', code);
  end if;

  insert into public.applications (kind, name, phone, email, business_type, business_name, social_url, maps_url, consent_pdpa, logo_path, logo_consent, terms_ack)
    values ('vendor', left(nm, 80), ph, em, left(trim(p_business_type), 80), left(trim(p_business_name), 120), left(trim(coalesce(p_social, '')), 300), left(trim(coalesce(p_maps, '')), 300), true,
            logo, logo is not null and coalesce(p_logo_consent, false), true);
  return json_build_object('ok', true, 'kind', 'vendor');
end $function$;
