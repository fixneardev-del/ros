-- Audit entries cover settings and postcode districts whose natural keys are
-- text, not UUIDs. Keep the audit trail for them instead of failing the insert
-- silently.
alter table public.audit_log
  alter column entity_id type text;

-- PostgREST caches column types. Without this, it keeps rejecting text keys
-- with "invalid input syntax for type uuid" until the service restarts.
notify pgrst, 'reload schema';
