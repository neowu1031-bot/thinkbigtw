-- retention_probe_readonly.sql
-- Read-only probe: query existing pg_cron schedules on the live database.
-- DO NOT execute any DELETE or INSERT here.
-- Run this before enabling the thinkbig-inquiries-retention cron job to confirm
-- whether a schedule with that name already exists and what SQL it runs.
--
-- Usage: paste into Supabase SQL editor (read-only user, or service_role in a BEGIN...ROLLBACK block).

select
  jobid,
  jobname,
  schedule,
  command,
  nodename,
  nodeport,
  database,
  username,
  active
from cron.job
order by jobname;
