-- Supabase schema for AI Career Coach

create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique,
  email text not null unique,
  name text,
  image_url text,
  industry text,
  bio text,
  experience integer,
  skills text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.industry_insights (
  id uuid primary key default gen_random_uuid(),
  industry text not null unique,
  salary_ranges jsonb not null default '[]'::jsonb,
  growth_rate double precision not null,
  demand_level text not null,
  top_skills text[] not null default '{}',
  market_outlook text not null,
  key_trends text[] not null default '{}',
  recommended_skills text[] not null default '{}',
  last_updated timestamptz not null default now(),
  next_update timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.resumes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.users(id) on delete cascade,
  content text not null,
  ats_score double precision,
  feedback text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  quiz_score double precision not null,
  questions jsonb not null default '[]'::jsonb,
  category text not null,
  improvement_tip text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists assessments_user_id_idx on public.assessments(user_id);

create table if not exists public.cover_letters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  content text not null,
  job_description text,
  company_name text not null,
  job_title text not null,
  status text not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cover_letters_user_id_idx on public.cover_letters(user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists users_set_updated_at on public.users;
create trigger users_set_updated_at
before update on public.users
for each row execute function public.set_updated_at();

drop trigger if exists industry_insights_set_updated_at on public.industry_insights;
create trigger industry_insights_set_updated_at
before update on public.industry_insights
for each row execute function public.set_updated_at();

drop trigger if exists resumes_set_updated_at on public.resumes;
create trigger resumes_set_updated_at
before update on public.resumes
for each row execute function public.set_updated_at();

drop trigger if exists assessments_set_updated_at on public.assessments;
create trigger assessments_set_updated_at
before update on public.assessments
for each row execute function public.set_updated_at();

drop trigger if exists cover_letters_set_updated_at on public.cover_letters;
create trigger cover_letters_set_updated_at
before update on public.cover_letters
for each row execute function public.set_updated_at();

alter table public.users enable row level security;
alter table public.industry_insights enable row level security;
alter table public.resumes enable row level security;
alter table public.assessments enable row level security;
alter table public.cover_letters enable row level security;

drop policy if exists "users can read own profile" on public.users;
drop policy if exists "users can insert own profile" on public.users;
drop policy if exists "users can update own profile" on public.users;

create policy "users can read own profile"
on public.users for select
using (auth.uid() = auth_user_id);

create policy "users can insert own profile"
on public.users for insert
with check (auth.uid() = auth_user_id);

create policy "users can update own profile"
on public.users for update
using (auth.uid() = auth_user_id)
with check (auth.uid() = auth_user_id);

do $$
declare
  policy_record record;
begin
  for policy_record in
    select policyname
    from pg_policies
    where schemaname = 'public' and tablename = 'industry_insights'
  loop
    execute format(
      'drop policy if exists %I on public.industry_insights',
      policy_record.policyname
    );
  end loop;
end $$;

create policy "industry insights are readable by signed-in users"
on public.industry_insights for select
using (auth.uid() is not null or auth.role() = 'service_role');

create policy "industry insights can be created by signed-in users"
on public.industry_insights for insert
with check (auth.uid() is not null or auth.role() = 'service_role');

create policy "industry insights can be updated by signed-in users"
on public.industry_insights for update
using (auth.uid() is not null or auth.role() = 'service_role')
with check (auth.uid() is not null or auth.role() = 'service_role');

drop policy if exists "users can read own resume" on public.resumes;
drop policy if exists "users can write own resume" on public.resumes;

create policy "users can read own resume"
on public.resumes for select
using (
  exists (
    select 1
    from public.users u
    where u.id = resumes.user_id and u.auth_user_id = auth.uid()
  )
);

create policy "users can write own resume"
on public.resumes for all
using (
  exists (
    select 1
    from public.users u
    where u.id = resumes.user_id and u.auth_user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.users u
    where u.id = resumes.user_id and u.auth_user_id = auth.uid()
  )
);

drop policy if exists "users can read own assessments" on public.assessments;
drop policy if exists "users can write own assessments" on public.assessments;

create policy "users can read own assessments"
on public.assessments for select
using (
  exists (
    select 1
    from public.users u
    where u.id = assessments.user_id and u.auth_user_id = auth.uid()
  )
);

create policy "users can write own assessments"
on public.assessments for all
using (
  exists (
    select 1
    from public.users u
    where u.id = assessments.user_id and u.auth_user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.users u
    where u.id = assessments.user_id and u.auth_user_id = auth.uid()
  )
);

drop policy if exists "users can read own cover letters" on public.cover_letters;
drop policy if exists "users can write own cover letters" on public.cover_letters;

create policy "users can read own cover letters"
on public.cover_letters for select
using (
  exists (
    select 1
    from public.users u
    where u.id = cover_letters.user_id and u.auth_user_id = auth.uid()
  )
);

create policy "users can write own cover letters"
on public.cover_letters for all
using (
  exists (
    select 1
    from public.users u
    where u.id = cover_letters.user_id and u.auth_user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.users u
    where u.id = cover_letters.user_id and u.auth_user_id = auth.uid()
  )
);
