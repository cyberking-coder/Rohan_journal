-- Phase 13 — a second screenshot per trade.
--
-- Users wanted to capture both the pre-entry chart (setup) and the
-- post-exit chart (outcome) on a single trade. The existing
-- `screenshot_url` column keeps its meaning — the "before" shot — and
-- a new `screenshot_url_after` sits alongside it.
--
-- Safe to re-run.

alter table public.trades
  add column if not exists screenshot_url_after text;

comment on column public.trades.screenshot_url       is 'Pre-entry / setup screenshot (storage path or legacy URL).';
comment on column public.trades.screenshot_url_after is 'Post-exit / outcome screenshot (storage path or legacy URL).';
