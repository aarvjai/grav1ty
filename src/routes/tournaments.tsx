import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site";
import { TournamentCard, SportsGrid } from "@/components/blocks";
import { useTournaments } from "@/lib/api";
export const Route = createFileRoute("/tournaments")({
  head: () => ({
    meta: [
      { title: "Tournaments — GRAVITY" },
      {
        name: "description",
        content: "Browse tournaments on GRAVITY, starting with KREEDOTSAV 2026 in Bengaluru.",
      },
      { property: "og:title", content: "Tournaments — GRAVITY" },
      {
        property: "og:description",
        content: "Browse tournaments on GRAVITY, starting with KREEDOTSAV 2026 in Bengaluru.",
      },
    ],
  }),
  component: TournamentsPage,
});

function TournamentsPage() {
  const { data: tournaments = [] } = useTournaments();
  return (
    <>
      <PageHero
        eyebrow="Tournaments"
        title="Where the competition lives."
        sub="Every tournament on GRAVITY — formats, venues, sports and schedules in one place."
      />
      <Section eyebrow="Featured" title="Upcoming">
        {tournaments.map((t) => (
          <TournamentCard key={t.slug} t={t} />
        ))}
      </Section>
      <Section eyebrow="11 disciplines" title="Sports at KREEDOTSAV 2026">
        <SportsGrid />
      </Section>
    </>
  );
}
