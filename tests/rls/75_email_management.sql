-- Admin-managed email settings and campaigns are admin-only.

-- A signed-in non-admin cannot read or change email template settings.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.email_template_settings;
  if v_count <> 0 then
    raise exception 'FAIL: a customer can read email template settings';
  end if;
end;
$$;

do $$
begin
  begin
    insert into public.email_template_settings (key, subject)
    values ('auth.welcome', 'Hijacked');
    raise exception 'FAIL: a customer inserted email template settings';
  exception
    when others then
      if sqlerrm not like 'new row violates row-level security policy%' then
        raise;
      end if;
  end;
end;
$$;

-- A signed-in non-admin cannot read or create marketing campaigns.
do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.email_campaigns;
  if v_count <> 0 then
    raise exception 'FAIL: a customer can read email campaigns';
  end if;
end;
$$;

do $$
begin
  begin
    insert into public.email_campaigns (subject, heading, body, sender_email)
    values ('Spam', 'Spam', 'Spam', 'info@hireros.com');
    raise exception 'FAIL: a customer inserted an email campaign';
  exception
    when others then
      if sqlerrm not like 'new row violates row-level security policy%' then
        raise;
      end if;
  end;
end;
$$;

reset role;
reset request.jwt.claim.sub;

-- An admin can read and manage email settings and campaigns.
reset role;
reset request.jwt.claim.sub;

set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000005';

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.email_template_settings;
  if v_count < 2 then
    raise exception 'FAIL: admin cannot read seeded email template settings';
  end if;
end;
$$;

insert into public.email_campaigns (subject, heading, body, sender_email, created_by)
values (
  'Pilot update',
  'Hello from ROS',
  'A service update for the pilot.',
  'info@hireros.com',
  'aaaaaaaa-0000-4000-8000-000000000005'
);

reset role;
reset request.jwt.claim.sub;
