-- Add start timestamp, outcome status, and lost minutes tracking to sessions
alter table sessions
  add column if not exists started_at timestamptz,
  add column if not exists status text not null default 'completed',
  add column if not exists lost_minutes int not null default 0;
