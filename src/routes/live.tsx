import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Radio, CalendarDays } from "lucide-react";
import { PageHero, Section } from "@/components/site";
import { MatchList, SportFilter } from "@/components/match";
import { useLiveUpdates, useMatches, useSports } from "@/lib/api";

export const Route = createFileRoute("/live")({
  head: () => ({
    meta: [
      { title: "Live Scores — GRAVITY" },
      {
        name: "description",
        content: "Real-time scores from GRAVITY tournaments, including KREEDOTSAV 2026.",
      },
      { property: "og:title", content: "Live Scores — GRAVITY" },
      {
        property: "og:description",
        content: "Real-time scores from GRAVITY tournaments, including KREEDOTSAV 2026.",
      },
    ],
  }),
  component: LivePage,
});

function LivePage() {
  const [sport, setSport] = useState("");
  const { data: sports } = useSports();
  const live = useMatches({ status: "live", sport: sport || undefined });
  const next = useMatches({ status: "scheduled", sport: sport || undefined, limit: 6 });
  useLiveUpdates();
  return (
    <>
      <PageHero
        eyebrow="Live Scores"
        title="Every point, as it happens."
        sub="Scores update on your screen the moment a scorekeeper enters them — no refresh needed."
      />
      <Section title="Live now">
        <SportFilter value={sport} onChange={setSport} sports={sports ?? []} />
        <MatchList
          matches={live.data}
          loading={live.isLoading}
          groupByDay={false}
          className="md:grid-cols-2"
          empty={{
            icon: <Radio className="h-5 w-5" />,
            title: "No matches live right now",
            body: "KREEDOTSAV 2026 begins December 9. Scores will update here in real time once play starts.",
          }}
        />
      </Section>
      <Section title="Up next">
        <MatchList
          matches={next.data}
          loading={next.isLoading}
          empty={{
            icon: <CalendarDays className="h-5 w-5" />,
            title: "Nothing scheduled yet",
            body: "Fixtures appear here once they're published after the draw.",
          }}
        />
      </Section>
    </>
  );
}
