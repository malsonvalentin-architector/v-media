-- Viled Hub — initial schema
-- Run once: `supabase db push` after linking project.
-- Creates: people, sources, raw_intake, masters, drafts, audit_log, archive.

create extension if not exists pgcrypto;

-- ───────── People (team roles) ─────────
create table if not exists people (
  id text primary key,                 -- CEO, CMO, HUB_EDITOR, ...
  name text not null,
  role text not null,
  avatar text,
  color text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ───────── Sources ─────────
create table if not exists sources (
  id text primary key,                 -- SRC-XXXX
  name text not null,
  type text not null,                  -- brand_hq, pr_agency, media, ...
  contact text,
  reliability int not null default 50,
  classification text not null default 'Standard',
  brands text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ───────── Raw Intake ─────────
create table if not exists raw_intake (
  id text primary key,                 -- RAW-<ts>-<rand>
  kind text not null,                  -- image|video|audio|pdf|url|text|file
  name text,
  mime text,
  size_bytes bigint,
  storage_path text,                   -- Supabase Storage key
  url text,
  text_body text,
  submitted_by text references people(id),
  status text not null default 'raw', -- raw|ingesting|review|routed|rejected
  created_at timestamptz not null default now()
);

-- ───────── Master records (46 fields) ─────────
create table if not exists masters (
  id text primary key,                 -- VH-YYYYMMDD-####
  raw_ref text references raw_intake(id) on delete set null,
  title text not null,
  summary text,
  information_type text,
  brand text[] not null default '{}',
  category text[] not null default '{}',
  market_city text[] not null default '{}',
  urgency int not null default 3,
  commercial_importance int not null default 3,
  image_importance int not null default 3,
  internal_only boolean not null default false,
  communication_goal text,
  content_layer_primary text,
  content_layer_secondary text,
  editorial_need boolean,
  combined_score int,
  embargo text,
  entities text[] not null default '{}',
  duplicate_status text,
  duplicate_match text,
  duplicate_score numeric,
  ai_confidence int,
  requires_review boolean not null default false,
  source_id text references sources(id),
  source_reliability int,
  owner text references people(id),
  status text not null default 'New',  -- New, Normalized, Under_AI_review, ...
  queue text,                          -- viled|smm|crm|internal|holding
  assigned_to text references people(id),
  deadline timestamptz,
  approval_status text not null default 'Pending',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists masters_queue_idx   on masters(queue);
create index if not exists masters_status_idx  on masters(status);
create index if not exists masters_urgency_idx on masters(urgency);

-- ───────── Drafts per channel ─────────
create table if not exists drafts (
  id uuid primary key default gen_random_uuid(),
  master_id text not null references masters(id) on delete cascade,
  channel text not null,               -- Telegram, Instagram, WhatsApp, Email, Journal
  body text not null,
  length_info text,
  hashtags text,
  cta text,
  variant int not null default 1,
  approved_by text references people(id),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists drafts_master_idx  on drafts(master_id);
create index if not exists drafts_channel_idx on drafts(channel);

-- ───────── Audit log ─────────
create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  master_id text references masters(id) on delete cascade,
  actor text references people(id),
  action text not null,                -- ingest, approve, reject, publish, ...
  detail jsonb,
  created_at timestamptz not null default now()
);

-- ───────── Archive (reusable materials) ─────────
create table if not exists archive (
  id text primary key,
  title text not null,
  summary text,
  brand text[] not null default '{}',
  tags text[] not null default '{}',
  reusable_rating int not null default 3,
  master_ref text references masters(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ───────── RLS (activate later when auth is wired) ─────────
-- alter table masters enable row level security;
-- create policy "read_all_hub" on masters for select using (auth.role() = 'authenticated');
