import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Users } from "lucide-react";
import { PageHero, Section, EmptyState } from "@/components/site";
import { SportFilter } from "@/components/match";
import { FollowButton } from "@/components/follow";
import { useSports, useTeams } from "@/lib/api";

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
  const [sport, setSport] = useState("");
  const { data: sports } = useSports();
  const { data: teams, isLoading } = useTeams(sport || undefined);
  const sportName = (slug: string) => sports?.find((s) => s.slug === slug)?.name ?? slug;
  return (
    <>
      <PageHero
        eyebrow="Teams"
        title="The squads behind the game."
        sub="Follow your college's teams to keep their matches at the top of your feed."
      />
      <Section title="Registered teams">
        <SportFilter value={sport} onChange={setSport} sports={sports ?? []} />
        {!isLoading && !teams?.length ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="Team registrations open soon"
            body="Participating colleges and squads for KREEDOTSAV 2026 will be listed here once registrations are confirmed."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {teams?.map((t) => (
              <div
                key={t.id}
                className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5"
              >
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-secondary font-display text-sm font-bold text-primary">
                  {(t.college?.short_name ?? t.name).slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{t.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {sportName(t.sport_slug)}
                    {t.gender ? ` · ${t.gender}` : ""}
                  </div>
                </div>
                <FollowButton type="team" id={t.id} />
              </div>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
