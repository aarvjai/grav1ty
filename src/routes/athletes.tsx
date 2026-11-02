import { createFileRoute } from "@tanstack/react-router";
import { User } from "lucide-react";
import { PageHero, Section, EmptyState } from "@/components/site";
export const Route = createFileRoute("/athletes")({
  head: () => ({
    meta: [
      { title: "Athletes — GRAVITY" },
      { name: "description", content: "Athlete profiles, achievements and performance on GRAVITY." },
      { property: "og:title", content: "Athletes — GRAVITY" },
      { property: "og:description", content: "Athlete profiles, achievements and performance on GRAVITY." },
    ],
  }),
  component: AthletesPage,
});

function AthletesPage() {
  return (
    <>
      <PageHero eyebrow="Athletes" title="Every athlete. Every story." sub="Profiles, achievements and performance history for athletes across colleges." />
      <Section title="Featured athletes">
        <EmptyState icon={<User className="h-5 w-5" />} title="Athlete profiles coming soon" body="Profiles will go live as athletes register for KREEDOTSAV 2026." />
      </Section>
    </>
  );
}
