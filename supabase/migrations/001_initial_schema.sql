-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Profiles (社内ユーザー)
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  email text not null,
  role text not null default 'member', -- 'admin' | 'member'
  avatar_url text,
  created_at timestamptz not null default now()
);

-- Candidates (候補者)
create table candidates (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  email text not null,
  phone text,
  position text,
  status text not null default 'screening',
  -- screening → first_interview → second_interview → final_interview → offer → hired | rejected
  notes text,
  source text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Interview Slots (面接可能枠設定)
create table availability_slots (
  id uuid primary key default uuid_generate_v4(),
  interviewer_id uuid references profiles(id) on delete cascade not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  is_booked boolean not null default false,
  created_at timestamptz not null default now()
);

-- Interviews (面接予定)
create table interviews (
  id uuid primary key default uuid_generate_v4(),
  candidate_id uuid references candidates(id) on delete cascade not null,
  slot_id uuid references availability_slots(id),
  interviewer_id uuid references profiles(id),
  stage text not null, -- 'first' | 'second' | 'final'
  start_at timestamptz not null,
  end_at timestamptz not null,
  location text, -- URL or room name
  status text not null default 'scheduled', -- 'scheduled' | 'completed' | 'cancelled'
  result text, -- 'pass' | 'fail' | null
  feedback text,
  booking_token text unique default encode(gen_random_bytes(16), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Tasks (タスク)
create table tasks (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  description text,
  candidate_id uuid references candidates(id) on delete cascade,
  interview_id uuid references interviews(id) on delete set null,
  assigned_to uuid references profiles(id),
  created_by uuid references profiles(id),
  due_at timestamptz,
  is_done boolean not null default false,
  priority text not null default 'medium', -- 'high' | 'medium' | 'low'
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Booking pages (候補者向け予約ページ設定)
create table booking_pages (
  id uuid primary key default uuid_generate_v4(),
  slug text unique not null,
  title text not null default '面接日程のご確認',
  description text,
  interviewer_id uuid references profiles(id) not null,
  duration_minutes integer not null default 60,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Trigger: updated_at自動更新
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger candidates_updated_at before update on candidates
  for each row execute procedure update_updated_at();
create trigger interviews_updated_at before update on interviews
  for each row execute procedure update_updated_at();
create trigger tasks_updated_at before update on tasks
  for each row execute procedure update_updated_at();

-- RLS (Row Level Security)
alter table profiles enable row level security;
alter table candidates enable row level security;
alter table availability_slots enable row level security;
alter table interviews enable row level security;
alter table tasks enable row level security;
alter table booking_pages enable row level security;

-- Policies: 認証済みユーザーは全データにアクセス可
create policy "authenticated users can read profiles" on profiles for select to authenticated using (true);
create policy "users can update own profile" on profiles for update to authenticated using (auth.uid() = id);

create policy "authenticated can all candidates" on candidates for all to authenticated using (true);
create policy "authenticated can all slots" on availability_slots for all to authenticated using (true);
create policy "authenticated can all interviews" on interviews for all to authenticated using (true);
create policy "authenticated can all tasks" on tasks for all to authenticated using (true);
create policy "authenticated can all booking_pages" on booking_pages for all to authenticated using (true);

-- 候補者向け予約: 公開アクセス (anonロール)
create policy "anon can read active booking pages" on booking_pages for select to anon using (is_active = true);
create policy "anon can read available slots" on availability_slots for select to anon using (is_booked = false);
create policy "anon can create interviews" on interviews for insert to anon with check (true);
create policy "anon can update slots booking" on availability_slots for update to anon using (true);

-- Profiles自動作成トリガー
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();
