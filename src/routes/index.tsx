import { createFileRoute, Link } from "@tanstack/react-router";
import { Radio, CalendarDays, Trophy, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Section, EmptyState, Pill } from "@/components/site";
import { TournamentCard, SportsGrid, AnnouncementCard, ViewAll } from "@/components/blocks";
import { FEATURED } from "@/lib/data";
import { MatchList } from "@/components/match";
import { useLiveUpdates, useMatches, useNews, useSports, useTournaments } from "@/lib/api";
import heroImg from "@/assets/hero.jpg";
import heroLight from "@/assets/hero-light.jpg";
import logo from "@/assets/gravity-logo.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GRAVITY — The Force Behind Sports" },
      { name: "description", content: "One platform. Every athlete. Every game. Home of KREEDOTSAV 2026, Bengaluru, Dec 9–13." },
      { property: "og:title", content: "GRAVITY — The Force Behind Sports" },
      { property: "og:description", content: "One platform. Every athlete. Every game." },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: sports = [] } = useSports();
  const { data: tournaments } = useTournaments();
  const { data: news = [] } = useNews(4);
  const live = useMatches({ status: "live", limit: 4 });
  const upcoming = useMatches({ status: "scheduled", limit: 4 });
  const results = useMatches({ status: "completed", limit: 4 });
  useLiveUpdates();
  const featured = tournaments?.[0] ?? FEATURED;
  return (
    <>
      <section className="relative -mt-20 flex text-foreground bg-background min-h-[100svh] items-center overflow-hidden">
        <img src={heroImg} alt="Athlete mid-air dunk" width={1920} height={1088}
          className="absolute inset-0 hidden h-full w-full object-cover object-[70%_center] dark:block" />
        <img src={heroLight} alt="" width={1920} height={1088}
          className="absolute inset-0 h-full w-full object-cover object-[70%_center] dark:hidden" />
        <div className="bg-side absolute inset-0" />
        <div className="absolute inset-0 bg-background/40 dark:bg-transparent md:bg-transparent" />
        <div className="bg-fade absolute inset-x-0 bottom-0 h-1/3" />
        <div className="relative mx-auto w-full max-w-7xl px-5 pt-16">
          <div className="max-w-3xl animate-rise">
            <Pill>KREEDOTSAV 2026 · Dec 9–13</Pill>
            <h1 className="mt-6"><img src={logo} alt="GRAVITY" width={527} height={344} className="h-40 w-auto invert sm:h-56 lg:h-64 dark:invert-0" /></h1>
            <p className="mt-5 font-display text-xl font-semibold tracking-wide text-primary sm:text-2xl">
              THE FORCE BEHIND SPORTS.
            </p>
            <p className="mt-4 text-lg text-muted-foreground">One platform. Every athlete. Every game.</p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button asChild variant="hero" size="xl"><Link to="/tournaments">Explore Tournaments</Link></Button>
              <Button asChild variant="ghostLine" size="xl"><Link to="/live">View Live Scores</Link></Button>
            </div>
          </div>
          <div className="mt-20 grid max-w-2xl grid-cols-3 gap-6 border-t border-border pt-6 text-sm">
            <div><div className="font-display text-3xl font-bold">{sports.length}</div><div className="text-muted-foreground">Sports</div></div>
            <div><div className="font-display text-3xl font-bold">5</div><div className="text-muted-foreground">Days</div></div>
            <div><div className="font-display text-3xl font-bold">1</div><div className="text-muted-foreground">Platform</div></div>
          </div>
        </div>
      </section>

      <Section eyebrow="Featured tournament" title="KREEDOTSAV 2026" action={<ViewAll to="/tournaments" label="All tournaments" />}>
        <TournamentCard t={featured} />
      </Section>

      <div className="mx-auto grid max-w-7xl gap-6 px-5 pt-24 lg:grid-cols-2">
        <div>
          <h2 className="mb-6 flex items-center gap-3 text-2xl font-bold"><Pill live>Live</Pill> Live matches</h2>
          <MatchList matches={live.data} loading={live.isLoading} groupByDay={false}
            empty={{ icon: <Radio className="h-5 w-5" />, title: "No matches live", body: "Live scores start with KREEDOTSAV 2026 on December 9." }} />
        </div>
        <div>
          <h2 className="mb-6 text-2xl font-bold">Upcoming fixtures</h2>
          <MatchList matches={upcoming.data} loading={upcoming.isLoading} groupByDay={false}
            empty={{ icon: <CalendarDays className="h-5 w-5" />, title: "Schedule coming soon", body: "Fixtures will be published after the draw." }} />
        </div>
      </div>

      <Section eyebrow="Disciplines" title="Featured sports">
        <SportsGrid />
      </Section>

      <div className="mx-auto grid max-w-7xl gap-6 px-5 pt-24 lg:grid-cols-2">
        <div>
          <div className="mb-6 flex items-center justify-between"><h2 className="text-2xl font-bold">Featured athletes</h2><ViewAll to="/athletes" label="Athletes" /></div>
          <EmptyState icon={<User className="h-5 w-5" />} title="Profiles coming soon" body="Athlete profiles go live as registrations open." />
        </div>
        <div>
          <div className="mb-6 flex items-center justify-between"><h2 className="text-2xl font-bold">Latest results</h2><ViewAll to="/fixtures" label="Results" /></div>
          <MatchList matches={results.data} loading={results.isLoading} groupByDay={false}
            empty={{ icon: <Trophy className="h-5 w-5" />, title: "No results yet", body: "Final scores appear here once matches finish." }} />
        </div>
      </div>

      <Section eyebrow="Announcements" title="Tournament news" action={<ViewAll to="/news" label="All news" />}>
        <div className="grid gap-4 md:grid-cols-2">
          {news.map((a) => <AnnouncementCard key={a.id} a={a} />)}
        </div>
      </Section>
    </>
  );
}
