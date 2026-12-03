# Grav1ty

Implement exactly the screenshot and nothing else

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://grav1ty.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2b403b32-0d37-48f8-a66d-8818998110bb).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Backend (Supabase)

GRAVITY uses [Supabase](https://supabase.com) for the database, sign-in and live score updates.
Without the env vars below, the site still runs and shows the static content from `src/lib/data.ts`.

### What's in it

| Table / view | Purpose |
| --- | --- |
| `sports`, `tournaments`, `tournament_sports`, `venues` | Competition setup (seeded with the 11 KREEDOTSAV sports) |
| `colleges`, `teams`, `athletes`, `team_members` | Who's playing. A team = one college's squad in one sport |
| `matches`, `match_events` | Fixtures, live scores and the minute-by-minute feed. **Realtime-enabled** |
| `news` | Announcements |
| `profiles`, `follows`, `predictions` | Fan accounts, followed teams/athletes, "Who wins?" votes |
| `match_cards`, `standings`, `college_leaderboard`, `prediction_totals` | Read-friendly views |

Security (row level security):
- Anyone can read competition data.
- Only **admins** create teams, fixtures and news. **Scorekeepers** and admins update scores and post match events.
- Fans can only edit their own follows and predictions. Predictions lock automatically when a match goes live.
- Winner, start time and end time are filled in automatically when a match is started or ended.

### Setup (about 10 minutes)

1. Create a project at supabase.com (free tier is fine).
2. In **SQL Editor**, run `supabase/migrations/20261204000000_init.sql`, then `supabase/seed.sql`.
   (Or with the CLI: `supabase link` then `supabase db push`.)
3. Copy `.env.example` to `.env` and fill in **Project URL** and the **anon / publishable key** from Settings → API.
4. On Vercel: Project → Settings → Environment Variables → add the same two `VITE_` variables, then redeploy.
5. In Supabase → Authentication → URL Configuration, set the Site URL to your Vercel domain.
6. Sign up on the site at `/account`, then make yourself admin in the SQL Editor:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.com');
   ```

   Use `role = 'scorekeeper'` for volunteers who only enter scores.

### Pages added

- `/match/:id` — scoreboard, live feed and fan predictions
- `/account` — sign in / sign up, and a personal feed of followed teams
- `/admin` — scorekeeper console: +/- scores, start / full time, set scores, post events; admins also add teams and publish fixtures
