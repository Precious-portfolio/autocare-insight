create extension if not exists pgcrypto;

create or replace function set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end; $$ language plpgsql;

create table organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table branches (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  name text not null,
  city text,
  created_at timestamptz not null default now(),
  unique (organisation_id, name)
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organisation_id uuid not null references organisations(id) on delete cascade,
  branch_id uuid references branches(id) on delete set null,
  full_name text not null,
  role text not null check (role in ('admin','manager','branch_manager','staff')),
  whatsapp_phone text,
  notify_whatsapp boolean not null default false,
  created_at timestamptz not null default now()
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  full_name text not null,
  email text,
  whatsapp_phone text,
  created_at timestamptz not null default now()
);

create table service_jobs (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  branch_id uuid not null references branches(id),
  customer_id uuid not null references customers(id),
  job_reference text not null,
  vehicle text,
  service_type text,
  status text not null default 'open' check (status in ('open','in_progress','completed','cancelled')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (organisation_id, job_reference)
);

create table feedback_requests (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  branch_id uuid not null references branches(id),
  customer_id uuid not null references customers(id),
  job_id uuid not null unique references service_jobs(id),
  token_hash text not null unique,
  status text not null default 'pending' check (status in ('pending','sent','submitted','expired','failed')),
  idempotency_key text not null unique,
  expires_at timestamptz not null,
  sent_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);

create table feedback (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  branch_id uuid not null references branches(id),
  customer_id uuid not null references customers(id),
  job_id uuid not null references service_jobs(id),
  request_id uuid not null unique references feedback_requests(id),
  comment text not null check (char_length(comment) between 1 and 2000),
  rating smallint check (rating between 1 and 5),
  processing_status text not null default 'received'
    check (processing_status in ('received','processing','analysed','routed','failed','needs_review')),
  queue text check (queue in ('ready_to_post','private','escalated','human_review')),
  priority text not null default 'normal' check (priority in ('normal','high','urgent')),
  escalation_reason text,
  publish_status text not null default 'not_reviewed'
    check (publish_status in ('not_reviewed','reviewed','published_manually')),
  publish_note text,
  resolution_status text not null default 'open' check (resolution_status in ('open','resolved')),
  resolved_at timestamptz,
  reviewed_by uuid references profiles(id),
  reviewed_at timestamptz,
  retry_count int not null default 0,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_feedback_updated before update on feedback
  for each row execute function set_updated_at();

create table sentiment_analyses (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  feedback_id uuid not null references feedback(id) on delete cascade,
  provider text not null,
  polarity text check (polarity in ('positive','neutral','negative','ambiguous')),
  sentiment_score int check (sentiment_score between 0 and 100),
  severity_score int check (severity_score between 0 and 100),
  severity_band text check (severity_band in ('none','mild','moderate','serious','severe')),
  confidence numeric(3,2) check (confidence between 0 and 1),
  intent text,
  main_point text,
  themes text[],
  is_valid boolean not null default true,
  validation_error text,
  raw_response jsonb,
  created_at timestamptz not null default now()
);

create table response_drafts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  feedback_id uuid not null references feedback(id) on delete cascade,
  draft_text text not null,
  status text not null default 'draft'
    check (status in ('draft','edited','approved','sent_manually','discarded')),
  edited_by uuid references profiles(id),
  approved_by uuid references profiles(id),
  sent_manually_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger trg_drafts_updated before update on response_drafts
  for each row execute function set_updated_at();

create table manager_alerts (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  feedback_id uuid not null references feedback(id) on delete cascade,
  branch_id uuid not null references branches(id),
  customer_id uuid not null references customers(id),
  alert_type text not null check (alert_type in ('severe_complaint','repeat_negative','unresolved_complaint')),
  severity_score int,
  reason text not null,
  status text not null default 'open' check (status in ('open','acknowledged','resolved')),
  acknowledged_by uuid references profiles(id),
  acknowledged_at timestamptz,
  resolved_by uuid references profiles(id),
  resolved_at timestamptz,
  resolution_note text,
  delivery_status text not null default 'not_sent' check (delivery_status in ('not_sent','simulated','sent','failed')),
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  unique (feedback_id, alert_type)
);

create table human_reviews (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations(id) on delete cascade,
  feedback_id uuid not null unique references feedback(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','completed')),
  reason text not null,
  reviewer_id uuid references profiles(id),
  final_polarity text check (final_polarity in ('positive','neutral','negative')),
  final_severity_band text check (final_severity_band in ('none','mild','moderate','serious','severe')),
  final_severity_score int check (final_severity_score between 0 and 100),
  note text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table workflow_events (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references organisations(id) on delete cascade,
  workflow_name text not null,
  event_type text not null,
  status text not null check (status in ('started','succeeded','failed','retried','skipped_duplicate')),
  entity_type text,
  entity_id uuid,
  idempotency_key text,
  attempt int not null default 1,
  payload jsonb,
  error_message text,
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references organisations(id) on delete cascade,
  user_id uuid references profiles(id),
  action text not null,
  entity_type text not null,
  entity_id uuid,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default now()
);

create table scoring_config (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null unique references organisations(id) on delete cascade,
  min_confidence numeric(3,2) not null default 0.70,
  positive_min_sentiment int not null default 65,
  mild_max int not null default 34,
  moderate_max int not null default 59,
  serious_max int not null default 79,
  alert_min_severity int not null default 80,
  token_ttl_hours int not null default 168,
  updated_at timestamptz not null default now()
);

create index on branches (organisation_id);
create index on profiles (organisation_id, branch_id);
create index on customers (organisation_id);
create index on service_jobs (organisation_id, branch_id, status);
create index on service_jobs (customer_id);
create index on feedback_requests (customer_id);
create index on feedback (organisation_id, branch_id, submitted_at desc);
create index on feedback (customer_id, submitted_at desc);
create index on feedback (processing_status);
create index on feedback (queue);
create index on sentiment_analyses (feedback_id, created_at desc);
create index on response_drafts (feedback_id);
create index on manager_alerts (organisation_id, status, created_at desc);
create index on manager_alerts (branch_id);
create index on workflow_events (idempotency_key);
create index on workflow_events (entity_type, entity_id);
create index on workflow_events (status, created_at desc);
create index on audit_logs (organisation_id, created_at desc);

create view customer_negative_history with (security_invoker = true) as
select
  f.id as feedback_id, f.organisation_id, f.customer_id, f.branch_id,
  f.submitted_at, f.resolution_status, f.job_id,
  a.severity_score, a.severity_band, a.sentiment_score
from feedback f
join lateral (
  select * from sentiment_analyses sa
  where sa.feedback_id = f.id and sa.is_valid
  order by sa.created_at desc limit 1
) a on true
where a.polarity = 'negative';

alter table organisations enable row level security;
alter table branches enable row level security;
alter table profiles enable row level security;
alter table customers enable row level security;
alter table service_jobs enable row level security;
alter table feedback_requests enable row level security;
alter table feedback enable row level security;
alter table sentiment_analyses enable row level security;
alter table response_drafts enable row level security;
alter table manager_alerts enable row level security;
alter table human_reviews enable row level security;
alter table workflow_events enable row level security;
alter table audit_logs enable row level security;
alter table scoring_config enable row level security;
