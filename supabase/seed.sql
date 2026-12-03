-- Real, already-published content only: the 11 sports, KREEDOTSAV 2026 and the two
-- announcements. Teams, athletes and fixtures are added by admins once confirmed.

insert into public.sports (slug, name, format, position, score_unit) values
  ('badminton',    'Badminton',    'Individual', 1,  'games'),
  ('basketball',   'Basketball',   'Team',       2,  'points'),
  ('chess',        'Chess',        'Mind',       3,  'points'),
  ('football',     'Football',     'Team',       4,  'goals'),
  ('handball',     'Handball',     'Team',       5,  'goals'),
  ('kabaddi',      'Kabaddi',      'Team',       6,  'points'),
  ('kho-kho',      'Kho-Kho',      'Team',       7,  'points'),
  ('table-tennis', 'Table Tennis', 'Individual', 8,  'games'),
  ('throwball',    'Throwball',    'Team',       9,  'sets'),
  ('tennis',       'Tennis',       'Individual', 10, 'sets'),
  ('volleyball',   'Volleyball',   'Team',       11, 'sets')
on conflict (slug) do nothing;

insert into public.tournaments (slug, name, level, host, city, start_date, end_date, status, featured) values
  ('kreedotsav-2026', 'KREEDOTSAV 2026', 'State-level Inter-Collegiate',
   'B.M.S. College of Engineering', 'Bengaluru', '2026-12-09', '2026-12-13', 'upcoming', true)
on conflict (slug) do nothing;

insert into public.tournament_sports (tournament_slug, sport_slug)
select 'kreedotsav-2026', slug from public.sports
on conflict do nothing;

insert into public.news (tag, title, body, published_at, tournament_slug) values
  ('KREEDOTSAV 2026', 'KREEDOTSAV 2026 confirmed for December 9–13',
   'B.M.S. College of Engineering, Bengaluru will host the state-level inter-collegiate fest across 11 sports.',
   '2026-11-02', 'kreedotsav-2026'),
  ('Platform', 'GRAVITY launches as the official platform',
   'Fixtures, results, teams and athlete profiles for KREEDOTSAV 2026 will be published here.',
   '2026-11-02', null);
