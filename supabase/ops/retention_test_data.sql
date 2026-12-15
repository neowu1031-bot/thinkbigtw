-- retention_test_data.sql
-- Test plan: verify the thinkbig-inquiries-retention cron job deletes only rows
-- with consent_at <= now() - interval '2 years' (730 days).
--
-- DO NOT execute on the production database or any environment with real user data.
-- Run in a fresh Supabase local dev instance (supabase start), then verify counts.
-- After passing locally, present the results to NEO before enabling the cron job.
--
-- Prerequisites:
--   1. supabase/migrations/20260927_thinkbig_inquiries.sql applied.
--   2. pg_cron extension enabled.
--   3. cron job NOT yet scheduled (this test verifies the DELETE logic only).
--
-- Test sources: one row per contact_method at 31 days old (must be retained)
-- and one row per contact_method at 731 days old (must be deleted).

-- ============================================================
-- Step 1: Insert test rows via the submit function.
-- Use service_role key in SQL editor; never expose to browsers.
-- ============================================================

-- 31-day-old rows (consent_at = now() - 31 days) → must be RETAINED after deletion.
select public.submit_thinkbig_inquiry(
  gen_random_uuid(), 'Test Email 31d', '', 'retention test', 'small', 'email', 'test-31d@example.invalid'
);
select public.submit_thinkbig_inquiry(
  gen_random_uuid(), 'Test Phone 31d', '', 'retention test', 'small', 'phone', '+886000000031'
);
select public.submit_thinkbig_inquiry(
  gen_random_uuid(), 'Test Line 31d', '', 'retention test', 'small', 'line', 'test-line-31d'
);

-- Back-date consent_at to 31 days ago.
update public.thinkbig_inquiries
set consent_at = now() - interval '31 days'
where contact in ('test-31d@example.invalid', '+886000000031', 'test-line-31d');

-- 731-day-old rows (consent_at = now() - 731 days) → must be DELETED after deletion.
select public.submit_thinkbig_inquiry(
  gen_random_uuid(), 'Test Email 731d', '', 'retention test', 'small', 'email', 'test-731d@example.invalid'
);
select public.submit_thinkbig_inquiry(
  gen_random_uuid(), 'Test Phone 731d', '', 'retention test', 'small', 'phone', '+886000000731'
);
select public.submit_thinkbig_inquiry(
  gen_random_uuid(), 'Test Line 731d', '', 'retention test', 'small', 'line', 'test-line-731d'
);

-- Back-date consent_at to 731 days ago.
update public.thinkbig_inquiries
set consent_at = now() - interval '731 days'
where contact in ('test-731d@example.invalid', '+886000000731', 'test-line-731d');

-- ============================================================
-- Step 2: Verify row counts before deletion.
-- Expected: 6 test rows total (3 at 31d, 3 at 731d).
-- ============================================================

select
  case when consent_at <= now() - interval '2 years' then 'to_delete' else 'to_retain' end as group,
  count(*) as row_count
from public.thinkbig_inquiries
where contact like '%example.invalid' or contact like '+88600000%' or contact like 'test-line-%'
group by 1;
-- Expected output:
--   to_delete | 3
--   to_retain | 3

-- ============================================================
-- Step 3: Run the exact DELETE the cron job executes.
-- ============================================================

delete from public.thinkbig_inquiries
where consent_at <= now() - interval '2 years'
  and contact in (
    'test-31d@example.invalid',
    'test-731d@example.invalid',
    '+886000000031',
    '+886000000731',
    'test-line-31d',
    'test-line-731d'
  );

-- ============================================================
-- Step 4: Verify counts after deletion.
-- ============================================================

-- Must equal 3 (the 31-day rows remain).
select count(*) as retained_count
from public.thinkbig_inquiries
where contact in ('test-31d@example.invalid', '+886000000031', 'test-line-31d');
-- Expected: 3

-- Must equal 0 (the 731-day rows are gone).
select count(*) as deleted_count
from public.thinkbig_inquiries
where contact in ('test-731d@example.invalid', '+886000000731', 'test-line-731d');
-- Expected: 0

-- ============================================================
-- Step 5: Clean up retained test rows.
-- ============================================================

delete from public.thinkbig_inquiries
where contact in ('test-31d@example.invalid', '+886000000031', 'test-line-31d');

-- ============================================================
-- Pass criteria (all four must hold before enabling cron):
--   A. Before DELETE: to_retain = 3, to_delete = 3.
--   B. After DELETE:  retained_count = 3, deleted_count = 0.
--   C. supabase/ops/retention_probe_readonly.sql shows no existing
--      'thinkbig-inquiries-retention' schedule in cron.job.
--   D. Zero rows in the production thinkbig_inquiries table that
--      are older than 2 years (run probe first to confirm).
-- ============================================================
