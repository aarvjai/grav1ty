import { createFileRoute } from "@tanstack/react-router";
import { Radio } from "lucide-react";
import { PageHero, Section, EmptyState } from "@/components/site";
export const Route = createFileRoute("/live")({
  head: () => ({
    meta: [
      { title: "Live Scores — GRAVITY" },
      { name: "description", content: "Real-time scores from GRAVITY tournaments, including KREEDOTSAV 2026." },
      { property: "og:title", content: "Live Scores — GRAVITY" },
      { property: "og:description", content: "Real-time scores from GRAVITY tournaments, including KREEDOTSAV 2026." },
    ],
  }),
  component: LivePage,
});

function LivePage() {
  return (
    <>
      <PageHero eyebrow="Live Scores" title="Every point, as it happens." sub="Live scores appear here the moment matches begin." />
      <Section title="Live now">
        <EmptyState icon={<Radio className="h-5 w-5" />} title="No matches live right now" body="KREEDOTSAV 2026 begins December 9. Scores will update here in real time once play starts." />
      </Section>
    </>
  );
}
