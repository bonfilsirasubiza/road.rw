-- V20: report moderation lifecycle — status + resolution timestamp
--
-- Reports had no lifecycle at all: a report row recorded only that someone
-- filed it, so "how much moderation have we actually done?" could not be
-- answered. Deriving it from safety_actions at read time was rejected because
-- a report can be actioned more than once, which double-counts, and because a
-- dismissed report (DISMISS) is resolved too — it is not "unhandled" simply
-- because nothing was punished.
--
-- status        NEW -> IN_REVIEW -> RESOLVED. IN_REVIEW is reserved for a
--               claim/take-in-progress step; nothing writes it yet.
-- resolved_at   when the report reached RESOLVED. Kept separate from
--               created_at because "resolved in the last 7 days" is a claim
--               about when work finished, not when it arrived. Counting
--               created_at would quietly report the wrong number for any
--               report that waited more than a few days.
--
-- Backfill: any report that already has a safety_action was, by definition,
-- actioned, so it becomes RESOLVED and takes the timestamp of its most recent
-- action. Everything else is NEW with a NULL resolved_at.

BEGIN;

ALTER TABLE public.reports
    ADD COLUMN IF NOT EXISTS status varchar(20) NOT NULL DEFAULT 'NEW',
    ADD COLUMN IF NOT EXISTS resolved_at timestamp;

-- Backfill from existing moderation history before the constraint is tightened.
UPDATE public.reports r
   SET status = 'RESOLVED',
       resolved_at = latest.actioned_at
  FROM (SELECT sa.report_id, MAX(sa.created_at) AS actioned_at
          FROM public.safety_actions sa
         GROUP BY sa.report_id) latest
 WHERE latest.report_id = r.id
   AND r.status <> 'RESOLVED';

-- A report cannot be resolved without a resolution time, and cannot carry a
-- resolution time while still being open. Both directions, so a bad write
-- fails loudly instead of skewing the public counter.
ALTER TABLE public.reports
    DROP CONSTRAINT IF EXISTS reports_status_check;

ALTER TABLE public.reports ADD CONSTRAINT reports_status_check CHECK (
    ((status)::text = ANY ((ARRAY[
        'NEW'::character varying,
        'IN_REVIEW'::character varying,
        'RESOLVED'::character varying
    ])::text[]))
);

ALTER TABLE public.reports
    DROP CONSTRAINT IF EXISTS reports_resolved_at_check;

ALTER TABLE public.reports ADD CONSTRAINT reports_resolved_at_check CHECK (
    (status = 'RESOLVED') = (resolved_at IS NOT NULL)
);

-- Serves the admin queue filter (WHERE status = ?).
CREATE INDEX IF NOT EXISTS idx_reports_status_created
    ON public.reports (status, created_at DESC);

-- Partial: the public "resolved in the last 7 days" counter only ever asks
-- about resolved rows, and resolved reports are a small fraction of the table.
CREATE INDEX IF NOT EXISTS idx_reports_resolved_at
    ON public.reports (resolved_at DESC)
    WHERE status = 'RESOLVED';

COMMIT;
