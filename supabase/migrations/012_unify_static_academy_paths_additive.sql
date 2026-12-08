-- =============================================================================
-- CompaZ 012: Unify static SLG academy URLs under https://www.compazplay.com/{git,sw,data}
-- Additive & idempotent update for portal_sites (no destructive DDL).
-- =============================================================================

UPDATE public.portal_sites
SET
  url = 'https://www.compazplay.com/git',
  updated_at = now()
WHERE slug = 'git-academy'
  AND url <> 'https://www.compazplay.com/git';

UPDATE public.portal_sites
SET
  url = 'https://www.compazplay.com/sw',
  updated_at = now()
WHERE slug = 'sw'
  AND url <> 'https://www.compazplay.com/sw';

UPDATE public.portal_sites
SET
  url = 'https://www.compazplay.com/data',
  updated_at = now()
WHERE slug = 'data'
  AND url <> 'https://www.compazplay.com/data';
