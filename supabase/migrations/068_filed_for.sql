-- "Filed for" (see CLAUDE.md "Procurement filing on behalf of another
-- requester"). Self-contained and idempotent (ADD COLUMN IF NOT EXISTS),
-- same pattern as every other migration in this project.

-- Display-only snapshot of who a request was actually filed for, typed in
-- by whoever submitted it (currently only surfaced to PROCUREMENT/
-- SUPERADMIN on /submit). Deliberately NOT a join to roles/people and
-- NEVER consulted for ownership, notifications, edit rights, or any
-- permission check — requester_email/requester_name (already on this
-- table) remain the sole source of truth for "whose request is this."
-- filed_for_email is free text, not validated against roles/people: the
-- filer may not know (or the person may not yet have) a real account.
ALTER TABLE requests ADD COLUMN IF NOT EXISTS filed_for_name TEXT;
ALTER TABLE requests ADD COLUMN IF NOT EXISTS filed_for_email TEXT;
