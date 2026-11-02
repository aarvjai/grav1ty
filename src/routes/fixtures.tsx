import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Trophy } from "lucide-react";
import { PageHero, Section, EmptyState } from "@/components/site";
export const Route = createFileRoute("/fixtures")({
  head: () => ({
    meta: [
      { title: "Fixtures & Results — GRAVITY" },
      { name: "description", content: "Match schedules and final results for GRAVITY tournaments." },
      { property: "og:title", content: "Fixtures & Results — GRAVITY" },
      { property: "og:description", content: "Match schedules and final results for GRAVITY tournaments." },
    ],
  }),
  component: FixturesPage,
});

function FixturesPage() {
  return (
    <>
      <PageHero eyebrow="Fixtures & Results" title="Know what's next." sub="Schedules, venues and final results for every match." />
      <Section title="Upcoming fixtures">
        <EmptyState icon={<CalendarDays className="h-5 w-5" />} title="Fixtures not yet published" body="The KREEDOTSAV 2026 match schedule (Dec 9–13) will be released after the draw." />
      </Section>
      <Section title="Latest results">
        <EmptyState icon={<Trophy className="h-5 w-5" />} title="No results yet" body="Final scores will appear here as matches are completed." />
      </Section>
    </>
  );
}
