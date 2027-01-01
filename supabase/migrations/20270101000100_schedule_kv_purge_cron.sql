CREATE EXTENSION IF NOT EXISTS pg_cron;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'lfhs_kv_purge_expired') THEN
    PERFORM cron.unschedule('lfhs_kv_purge_expired');
  END IF;
  PERFORM cron.schedule('lfhs_kv_purge_expired', '17 * * * *', 'SELECT public.kv_purge_expired();');
END
$$;
