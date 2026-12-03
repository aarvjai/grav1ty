-- GRAVITY backend schema
-- Run with the Supabase CLI (`supabase db push`) or paste into the SQL editor.
-- Public data is readable by anyone; only admins/scorekeepers write match data;
-- fans manage their own follows and predictions.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.sport_format as enum ('Team', 'Individual', 'Mind');
create type public.tournament_status as enum ('upcoming', 'live', 'completed');
create type public.match_status as enum ('scheduled', 'live', 'completed', 'postponed', 'cancelled');
create type public.user_role as enum ('fan', 'scorekeeper', 'admin');
create type public.follow_target as enum ('team', 'athlete', 'sport', 'college');
create type public.match_side as enum ('home', 'away', 'draw');

-- ---------------------------------------------------------------------------
-- Reference data
-- ---------------------------------------------------------------------------
create table public.sports (
  slug          text primary key,
  name          text not null,
  format        public.sport_format not null,
  position      int  not null default 0,
  -- How scores read for this sport, e.g. 'goals', 'points', 'sets'
  score_unit    text not null default 'points'
);

create table public.colleges (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  name          text not null,
  short_name    text,
  city          text,
  logo_url      text,
  primary_color text,
  created_at    timestamptz not null default now()
);

create table public.tournaments (
  slug          text primary key,
  name          text not null,
  level         text not null,
  host          text not null,
  city          text not null,
  start_date    date not null,
  end_date      date not null,
  status        public.tournament_status not null default 'upcoming',
  featured      boolean not null default false,
  cover_url     text,
  created_at    timestamptz not null default now()
);

create table public.tournament_sports (
  tournament_slug text references public.tournaments(slug) on delete cascade,
  sport_slug      text references public.sports(slug) on delete cascade,
  primary key (tournament_slug, sport_slug)
);

create table public.venues (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  tournament_slug text references public.tournaments(slug) on delete cascade
);

-- A team is one college's squad in one sport at one tournament.
create table public.teams (
  id            uuid primary key default gen_random_uuid(),
  college_id    uuid not null references public.colleges(id) on delete cascade,
  sport_slug    text not null references public.sports(slug),
  tournament_slug text not null references public.tournaments(slug) on delete cascade,
  name          text not null,
  gender        text check (gender in ('men', 'women', 'mixed')),
  created_at    timestamptz not null default now(),
  unique (college_id, sport_slug, tournament_slug, gender)
);

create table public.athletes (
  id            uuid primary key default gen_random_uuid(),
  slug          text unique not null,
  full_name     text not null,
  college_id    uuid references public.colleges(id) on delete set null,
  photo_url     text,
  bio           text,
  -- Links to a fan account if the athlete claims their profile
  user_id       uuid references auth.users(id) on delete set null,
  created_at    timestamptz not null default now()
);

create table public.team_members (
  team_id       uuid references public.teams(id) on delete cascade,
  athlete_id    uuid references public.athletes(id) on delete cascade,
  jersey_number int,
  position      text,
  is_captain    boolean not null default false,
  primary key (team_id, athlete_id)
);

-- ---------------------------------------------------------------------------
-- Matches & live data
-- ---------------------------------------------------------------------------
create table public.matches (
  id              uuid primary key default gen_random_uuid(),
  tournament_slug text not null references public.tournaments(slug) on delete cascade,
  sport_slug      text not null references public.sports(slug),
  round           text,                       -- 'Group A', 'Quarter-final', ...
  venue_id        uuid references public.venues(id) on delete set null,
  scheduled_at    timestamptz not null,
  status          public.match_status not null default 'scheduled',
  -- Team sports use *_team_id; individual sports and chess use *_athlete_id.
  home_team_id    uuid references public.teams(id) on delete set null,
  away_team_id    uuid references public.teams(id) on delete set null,
  home_athlete_id uuid references public.athletes(id) on delete set null,
  away_athlete_id uuid references public.athletes(id) on delete set null,
  home_score      int not null default 0,
  away_score      int not null default 0,
  score_detail    text,                       -- '21-18, 19-21, 21-15'
  period          text,                       -- '2nd half', 'Set 3', 'Q4'
  winner          public.match_side,
  started_at      timestamptz,
  ended_at        timestamptz,
  updated_at      timestamptz not null default now(),
  constraint one_entrant_kind check (
    (home_team_id is null and away_team_id is null)
    or (home_athlete_id is null and away_athlete_id is null)
  )
);
create index matches_status_idx on public.matches (status, scheduled_at);
create index matches_tournament_idx on public.matches (tournament_slug, sport_slug);

create table public.match_events (
  id            uuid primary key default gen_random_uuid(),
  match_id      uuid not null references public.matches(id) on delete cascade,
  minute        text,                        -- '43', '45+2', 'Set 2'
  kind          text not null,               -- 'goal', 'point', 'raid', 'card', 'sub', 'note'
  side          public.match_side,
  athlete_id    uuid references public.athletes(id) on delete set null,
  description   text,
  created_by    uuid references auth.users(id) default auth.uid(),
  created_at    timestamptz not null default now()
);
create index match_events_match_idx on public.match_events (match_id, created_at);

create table public.news (
  id            uuid primary key default gen_random_uuid(),
  tag           text not null,
  title         text not null,
  body          text not null,
  image_url     text,
  published_at  timestamptz not null default now(),
  tournament_slug text references public.tournaments(slug) on delete set null
);

-- ---------------------------------------------------------------------------
-- Fans
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  display_name  text,
  college_id    uuid references public.colleges(id) on delete set null,
  role          public.user_role not null default 'fan',
  created_at    timestamptz not null default now()
);

create table public.follows (
  user_id       uuid not null references auth.users(id) on delete cascade default auth.uid(),
  target_type   public.follow_target not null,
  target_id     text not null,              -- uuid for team/athlete/college, slug for sport
  created_at    timestamptz not null default now(),
  primary key (user_id, target_type, target_id)
);

create table public.predictions (
  user_id       uuid not null references auth.users(id) on delete cascade default auth.uid(),
  match_id      uuid not null references public.matches(id) on delete cascade,
  pick          public.match_side not null,
  created_at    timestamptz not null default now(),
  primary key (user_id, match_id)
);

-- ---------------------------------------------------------------------------
-- Helpers, triggers, views
-- ---------------------------------------------------------------------------
create or replace function public.current_role_is(roles public.user_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = any(roles));
$$;

create or replace function public.can_score() returns boolean
language sql stable as $$ select public.current_role_is(array['scorekeeper','admin']::public.user_role[]); $$;

create or replace function public.is_admin() returns boolean
language sql stable as $$ select public.current_role_is(array['admin']::public.user_role[]); $$;

-- Auto-create a profile on sign-up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Stamp match timestamps and the winner as status changes
create or replace function public.touch_match()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  if new.status = 'live' and old.status is distinct from 'live' and new.started_at is null then
    new.started_at := now();
  end if;
  if new.status = 'completed' and old.status is distinct from 'completed' then
    new.ended_at := coalesce(new.ended_at, now());
    if new.winner is null then
      new.winner := case
        when new.home_score > new.away_score then 'home'
        when new.away_score > new.home_score then 'away'
        else 'draw' end;
    end if;
  end if;
  return new;
end $$;
create trigger matches_touch before update on public.matches
  for each row execute function public.touch_match();

-- Fans may only predict before kick-off, and cannot change roles themselves
create or replace function public.guard_prediction()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.matches m where m.id = new.match_id and m.status <> 'scheduled') then
    raise exception 'Predictions close when the match starts';
  end if;
  return new;
end $$;
create trigger predictions_guard before insert or update on public.predictions
  for each row execute function public.guard_prediction();

create or replace function public.guard_profile_role()
returns trigger language plpgsql as $$
begin
  -- auth.uid() is null in the SQL editor / service role, which is how the first admin is made
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  return new;
end $$;
create trigger profiles_role_guard before update on public.profiles
  for each row execute function public.guard_profile_role();

-- Matches with entrant names resolved, for list views
create or replace view public.match_cards with (security_invoker = true) as
select
  m.*,
  s.name  as sport_name,
  v.name  as venue_name,
  coalesce(ht.name, ha.full_name) as home_name,
  coalesce(at.name, aa.full_name) as away_name,
  coalesce(hc.short_name, hc.name, hac.short_name) as home_college,
  coalesce(ac.short_name, ac.name, aac.short_name) as away_college
from public.matches m
join public.sports s on s.slug = m.sport_slug
left join public.venues v on v.id = m.venue_id
left join public.teams ht on ht.id = m.home_team_id
left join public.teams at on at.id = m.away_team_id
left join public.colleges hc on hc.id = ht.college_id
left join public.colleges ac on ac.id = at.college_id
left join public.athletes ha on ha.id = m.home_athlete_id
left join public.athletes aa on aa.id = m.away_athlete_id
left join public.colleges hac on hac.id = ha.college_id
left join public.colleges aac on aac.id = aa.college_id;

-- Fan-vote split per match
create or replace view public.prediction_totals with (security_invoker = false) as
select match_id,
  count(*) filter (where pick = 'home') as home,
  count(*) filter (where pick = 'away') as away,
  count(*) filter (where pick = 'draw') as draw
from public.predictions group by match_id;

-- Points table per sport (3 win / 1 draw), from completed team matches
create or replace view public.standings with (security_invoker = true) as
with r as (
  select tournament_slug, sport_slug, home_team_id as team_id,
         home_score as gf, away_score as ga, winner = 'home' as w, winner = 'draw' as d, winner = 'away' as l
  from public.matches where status = 'completed' and home_team_id is not null
  union all
  select tournament_slug, sport_slug, away_team_id,
         away_score, home_score, winner = 'away', winner = 'draw', winner = 'home'
  from public.matches where status = 'completed' and away_team_id is not null
)
select r.tournament_slug, r.sport_slug, r.team_id, t.name as team_name,
  count(*) as played,
  count(*) filter (where w) as won,
  count(*) filter (where d) as drawn,
  count(*) filter (where l) as lost,
  sum(gf) as scored, sum(ga) as conceded,
  count(*) filter (where w) * 3 + count(*) filter (where d) as points
from r join public.teams t on t.id = r.team_id
group by r.tournament_slug, r.sport_slug, r.team_id, t.name;

-- Medal-table style leaderboard: completed wins per college
create or replace view public.college_leaderboard with (security_invoker = true) as
select c.id as college_id, c.name, c.short_name,
  count(*) as wins
from public.matches m
join public.teams t on t.id = case m.winner when 'home' then m.home_team_id when 'away' then m.away_team_id end
join public.colleges c on c.id = t.college_id
where m.status = 'completed'
group by c.id, c.name, c.short_name;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.sports            enable row level security;
alter table public.colleges          enable row level security;
alter table public.tournaments       enable row level security;
alter table public.tournament_sports enable row level security;
alter table public.venues            enable row level security;
alter table public.teams             enable row level security;
alter table public.athletes          enable row level security;
alter table public.team_members      enable row level security;
alter table public.matches           enable row level security;
alter table public.match_events      enable row level security;
alter table public.news              enable row level security;
alter table public.profiles          enable row level security;
alter table public.follows           enable row level security;
alter table public.predictions       enable row level security;

-- Public read on all competition data
do $$
declare t text;
begin
  foreach t in array array['sports','colleges','tournaments','tournament_sports','venues','teams',
                           'athletes','team_members','matches','match_events','news']
  loop
    execute format('create policy "public read" on public.%I for select using (true)', t);
    execute format('create policy "admin write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;

-- Scorekeepers update live matches and log events
create policy "scorekeeper update matches" on public.matches
  for update using (public.can_score()) with check (public.can_score());
create policy "scorekeeper insert events" on public.match_events
  for insert with check (public.can_score());
create policy "scorekeeper delete events" on public.match_events
  for delete using (public.can_score());

-- Profiles: public display names, self-edit
create policy "profiles read" on public.profiles for select using (true);
create policy "profiles self update" on public.profiles for update using (id = auth.uid() or public.is_admin());

-- Follows & predictions: own rows only
create policy "own follows" on public.follows
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own predictions read" on public.predictions
  for select using (user_id = auth.uid());
create policy "own predictions write" on public.predictions
  for insert with check (user_id = auth.uid());
create policy "own predictions update" on public.predictions
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select on public.prediction_totals to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Realtime: push score changes and events to fans instantly
-- ---------------------------------------------------------------------------
alter publication supabase_realtime add table public.matches;
alter publication supabase_realtime add table public.match_events;
