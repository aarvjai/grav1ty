import { createFileRoute } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { PageHero, Section, EmptyState } from "@/components/site";
export const Route = createFileRoute("/teams")({
  head: () => ({
    meta: [
      { title: "Teams — GRAVITY" },
      { name: "description", content: "College teams competing in GRAVITY tournaments." },
      { property: "og:title", content: "Teams — GRAVITY" },
      { property: "og:description", content: "College teams competing in GRAVITY tournaments." },
    ],
  }),
  component: TeamsPage,
});

function TeamsPage() {
  return (
    <>
      <PageHero eyebrow="Teams" title="The squads behind the game." sub="College teams, rosters and records across every sport." />
      <Section title="Registered teams">
        <EmptyState icon={<Users className="h-5 w-5" />} title="Team registrations open soon" body="Participating colleges and squads for KREEDOTSAV 2026 will be listed here once registrations are confirmed." />
      </Section>
    </>
  );
}
