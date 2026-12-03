import { createFileRoute } from "@tanstack/react-router";
import { User } from "lucide-react";
import { PageHero, Section, EmptyState } from "@/components/site";
import { FollowButton } from "@/components/follow";
import { useAthletes } from "@/lib/api";

export const Route = createFileRoute("/athletes")({
  head: () => ({
    meta: [
      { title: "Athletes — GRAVITY" },
      { name: "description", content: "Athlete profiles across colleges competing on GRAVITY." },
      { property: "og:title", content: "Athletes — GRAVITY" },
      {
        property: "og:description",
        content: "Athlete profiles across colleges competing on GRAVITY.",
      },
    ],
  }),
  component: AthletesPage,
});

function AthletesPage() {
  const { data, isLoading } = useAthletes();
  return (
    <>
      <PageHero
        eyebrow="Athletes"
        title="Every athlete. Every story."
        sub="Profiles, achievements and performance history for athletes across colleges."
      />
      <Section title="Athletes">
        {!isLoading && !data?.length ? (
          <EmptyState
            icon={<User className="h-5 w-5" />}
            title="Athlete profiles coming soon"
            body="Profiles will go live as athletes register for KREEDOTSAV 2026."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data?.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5"
              >
                {a.photo_url ? (
                  <img
                    src={a.photo_url}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-secondary text-primary">
                    <User className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{a.full_name}</div>
                  {a.college && (
                    <div className="truncate text-xs text-muted-foreground">
                      {a.college.short_name ?? a.college.name}
                    </div>
                  )}
                </div>
                <FollowButton type="athlete" id={a.id} />
              </div>
            ))}
          </div>
        )}
      </Section>
    </>
  );
}
