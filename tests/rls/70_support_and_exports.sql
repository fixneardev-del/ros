-- The support inbox, the export log and the report triage fields.
--
-- A message sent through the public contact form is written by an anonymous
-- visitor but may only be read by an administrator.

-- A visitor sends a message through the contact form.
set local role anon;

insert into public.contact_messages (name, email, subject, message)
values (
  'Ros Tester',
  'ros.tester@example.test',
  'Question about the pilot',
  'Is ROS coming to my street soon?'
);

reset role;
reset request.jwt.claim.sub;

-- A signed-in non-admin cannot read the inbox.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.contact_messages;
  if v_count <> 0 then
    raise exception 'FAIL: a customer can read the support inbox';
  end if;
end;
$$;

-- A visitor cannot write a message that is already marked as answered.
do $$
begin
  begin
    insert into public.contact_messages (name, email, subject, message, status)
    values (
      'Ros Tester',
      'ros.tester@example.test',
      'Pretending to be answered',
      'This should never be accepted by the row level security rules.',
      'replied'
    );

    raise exception 'FAIL: a visitor marked their own message as answered';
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

-- A visitor cannot write a message that claims to have arrived by email.
-- Only the webhook, which runs with the service role, may record that origin.
set local role anon;

do $$
begin
  begin
    insert into public.contact_messages (name, email, subject, message, source)
    values (
      'Ros Tester',
      'ros.tester@example.test',
      'Pretending to be email',
      'This should never be accepted by the row level security rules.',
      'email'
    );

    raise exception 'FAIL: a visitor wrote a message that claimed to be email';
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

-- The admin can read the inbox and answer the message.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000005';

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.contact_messages;
  if v_count <> 1 then
    raise exception 'FAIL: the admin cannot read the support inbox';
  end if;
end;
$$;

update public.contact_messages
set status = 'replied',
    reply = 'Yes, we are coming to your street next month.',
    replied_at = now(),
    replied_by = 'aaaaaaaa-0000-4000-8000-000000000005'
where email = 'ros.tester@example.test';

reset role;
reset request.jwt.claim.sub;

-- A customer cannot change a message. Row level security hides the row
-- from the update, so the write is a silent no-op rather than an error.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';

update public.contact_messages
set status = 'closed'
where email = 'ros.tester@example.test';

reset role;
reset request.jwt.claim.sub;

do $$
declare
  v_status text;
begin
  select status into v_status
  from public.contact_messages
  where email = 'ros.tester@example.test';

  if v_status <> 'replied' then
    raise exception 'FAIL: a customer changed a support message';
  end if;
end;
$$;

-- The export log is admin only, in both directions.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000001';

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.export_downloads;
  if v_count <> 0 then
    raise exception 'FAIL: a customer can read the export log';
  end if;
end;
$$;

do $$
begin
  begin
    insert into public.export_downloads (actor_id, export_type, row_count)
    values (
      'aaaaaaaa-0000-4000-8000-000000000001',
      'providers',
      10
    );

    raise exception 'FAIL: a customer wrote to the export log';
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

set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000005';

insert into public.export_downloads (actor_id, export_type, row_count)
values (
  'aaaaaaaa-0000-4000-8000-000000000005',
  'providers',
  3
);

reset role;
reset request.jwt.claim.sub;

do $$
declare
  v_count int;
begin
  select count(*) into v_count from public.export_downloads;
  if v_count <> 1 then
    raise exception 'FAIL: the admin could not record an export download';
  end if;
end;
$$;

-- The audit log keeps the previous and new value of a settings change, so an
-- admin can see exactly what moved.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000005';

insert into public.audit_log (
  actor_id, action, entity_type, entity_id, metadata, previous_value, new_value
)
values (
  'aaaaaaaa-0000-4000-8000-000000000005',
  'setting.updated',
  'site_setting',
  'a4f2f5c8-2d1e-4b3a-9c7d-1e2f3a4b5c6d',
  '{"label":"Support email address"}',
  'hello@example.com',
  'support@ros.test'
);

reset role;
reset request.jwt.claim.sub;

do $$
declare
  v_previous text;
  v_new text;
begin
  select previous_value, new_value into v_previous, v_new
  from public.audit_log
  where action = 'setting.updated'
  order by created_at desc
  limit 1;

  if v_previous <> 'hello@example.com' then
    raise exception 'FAIL: the audit log did not keep the previous value';
  end if;

  if v_new <> 'support@ros.test' then
    raise exception 'FAIL: the audit log did not keep the new value';
  end if;
end;
$$;

-- A test record is marked on the profile, so the pilot figures can leave it
-- out without touching any other table.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000005';

update public.profiles
set is_test = true
where id = 'aaaaaaaa-0000-4000-8000-000000000001';

reset role;
reset request.jwt.claim.sub;

do $$
declare
  v_test boolean;
begin
  select is_test into v_test
  from public.profiles
  where id = 'aaaaaaaa-0000-4000-8000-000000000001';

  if v_test is not true then
    raise exception 'FAIL: a profile could not be marked as a test record';
  end if;
end;
$$;

-- A provider cannot mark their own profile as a test record.
set local role authenticated;
set local request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000003';

do $$
begin
  begin
    update public.profiles
    set is_test = true
    where id = 'aaaaaaaa-0000-4000-8000-000000000003';

    raise exception 'FAIL: a provider marked their own profile as a test record';
  exception
    when others then
      if sqlerrm not like 'Only an administrator can change roles or suspension.%' then
        raise;
      end if;
  end;
end;
$$;

reset role;
reset request.jwt.claim.sub;

do $$
declare
  v_test boolean;
begin
  select is_test into v_test
  from public.profiles
  where id = 'aaaaaaaa-0000-4000-8000-000000000003';

  if v_test is not false then
    raise exception 'FAIL: a provider marked their own profile as a test record';
  end if;
end;
$$;
