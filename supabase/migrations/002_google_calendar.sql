-- Googleカレンダー連携トークン保存テーブル
create table google_calendar_tokens (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) on delete cascade not null unique,
  access_token text not null,
  refresh_token text not null,
  expiry_date bigint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table google_calendar_tokens enable row level security;
create policy "users can manage own google tokens" on google_calendar_tokens
  for all to authenticated using (auth.uid() = user_id);

create trigger google_calendar_tokens_updated_at before update on google_calendar_tokens
  for each row execute procedure update_updated_at();
