import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarDays, Trophy, ListOrdered } from "lucide-react";
import { PageHero, Section, EmptyState } from "@/components/site";
import { MatchList, SportFilter } from "@/components/match";
import { useLiveUpdates, useMatches, useSports, useStandings } from "@/lib/api";

export const Route = createFileRoute("/fixtures")({
  head: () => ({
    meta: [
      { title: "Fixtures & Results — GRAVITY" },
      {
        name: "description",
        content: "Match schedules, final results and standings for GRAVITY tournaments.",
      },
      { property: "og:title", content: "Fixtures & Results — GRAVITY" },
      {
        property: "og:description",
        content: "Match schedules, final results and standings for GRAVITY tournaments.",
      },
    ],
  }),
  component: FixturesPage,
});

function FixturesPage() {
  const [sport, setSport] = useState("");
  const { data: sports } = useSports();
  const upcoming = useMatches({
    status: ["scheduled", "live", "postponed"],
    sport: sport || undefined,
  });
  const results = useMatches({ status: "completed", sport: sport || undefined, limit: 30 });
  useLiveUpdates();
  return (
    <>
      <PageHero
        eyebrow="Fixtures & Results"
        title="Know what's next."
        sub="Schedules, venues, final results and standings for every match."
      />
      <Section title="Fixtures">
        <SportFilter value={sport} onChange={setSport} sports={sports ?? []} />
        <MatchList
          matches={upcoming.data}
          loading={upcoming.isLoading}
          empty={{
            icon: <CalendarDays className="h-5 w-5" />,
            title: "Fixtures not yet published",
            body: "The KREEDOTSAV 2026 match schedule (Dec 9–13) will be released after the draw.",
          }}
        />
      </Section>
      {sport && (
        <StandingsTable sport={sport} name={sports?.find((s) => s.slug === sport)?.name ?? ""} />
      )}
      <Section title="Latest results">
        <MatchList
          matches={results.data}
          loading={results.isLoading}
          empty={{
            icon: <Trophy className="h-5 w-5" />,
            title: "No results yet",
            body: "Final scores will appear here as matches are completed.",
          }}
        />
      </Section>
    </>
  );
}

function StandingsTable({ sport, name }: { sport: string; name: string }) {
  const { data } = useStandings(sport);
  return (
    <Section title={`${name} standings`}>
      {!data?.length ? (
        <EmptyState
          icon={<ListOrdered className="h-5 w-5" />}
          title="No standings yet"
          body="The table fills in as results come in. Win = 3 pts, draw = 1."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm tabular-nums">
            <thead className="text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-3 text-left">#</th>
                <th className="px-4 py-3 text-left">Team</th>
                <th className="px-3 py-3">P</th>
                <th className="px-3 py-3">W</th>
                <th className="px-3 py-3">D</th>
                <th className="px-3 py-3">L</th>
                <th className="px-3 py-3">+/-</th>
                <th className="px-4 py-3">Pts</th>
              </tr>
            </thead>
            <tbody>
              {data.map((r, i) => (
                <tr key={r.team_id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                  <td className="px-4 py-3 font-semibold">{r.team_name}</td>
                  <td className="px-3 py-3 text-center">{r.played}</td>
                  <td className="px-3 py-3 text-center">{r.won}</td>
                  <td className="px-3 py-3 text-center">{r.drawn}</td>
                  <td className="px-3 py-3 text-center">{r.lost}</td>
                  <td className="px-3 py-3 text-center">{r.scored - r.conceded}</td>
                  <td className="px-4 py-3 text-center font-bold text-primary">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  );
}
