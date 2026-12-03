import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, MapPin, CalendarDays, Activity } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/site";
import { StatusBadge, fmtTime } from "@/components/match";
import { cn } from "@/lib/utils";
import {
  useLiveUpdates,
  useMatch,
  useMatchEvents,
  useMyPrediction,
  usePredict,
  usePredictionTotals,
  useSession,
  type MatchCard,
  type Side,
} from "@/lib/api";

export const Route = createFileRoute("/match/$id")({
  head: () => ({ meta: [{ title: "Match — GRAVITY" }] }),
  component: MatchPage,
});

function MatchPage() {
  const { id } = Route.useParams();
  const { data: m, isLoading } = useMatch(id);
  const { data: events } = useMatchEvents(id, m?.status === "live");
  useLiveUpdates(id);

  if (isLoading)
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  if (!m)
    return (
      <div className="mx-auto max-w-3xl px-5 pt-20">
        <EmptyState
          icon={<Activity className="h-5 w-5" />}
          title="Match not found"
          body="It may have been removed or the link is wrong."
        />
      </div>
    );

  const showScore = m.status === "live" || m.status === "completed";
  return (
    <div className="mx-auto max-w-3xl px-5 pt-12">
      <div className="rounded-3xl border border-border bg-card p-6 md:p-10">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            <span className="font-semibold text-foreground">{m.sport_name}</span>
            {m.round && ` · ${m.round}`}
          </span>
          <StatusBadge status={m.status} period={m.period} />
        </div>
        <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-center">
          <Entrant name={m.home_name} college={m.home_college} won={m.winner === "home"} />
          <div className="font-display text-5xl font-bold tabular-nums md:text-6xl">
            {showScore ? (
              <>
                {m.home_score}
                <span className="mx-2 text-muted-foreground">–</span>
                {m.away_score}
              </>
            ) : (
              <span className="text-2xl text-muted-foreground">vs</span>
            )}
          </div>
          <Entrant name={m.away_name} college={m.away_college} won={m.winner === "away"} />
        </div>
        {m.score_detail && (
          <p className="mt-4 text-center text-sm text-muted-foreground">{m.score_detail}</p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 border-t border-border pt-6 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-primary" />
            {fmtTime(m.scheduled_at)}
          </span>
          {m.venue_name && (
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary" />
              {m.venue_name}
            </span>
          )}
        </div>
      </div>

      <Predictions m={m} />

      <h2 className="mb-4 mt-12 text-2xl font-bold">Match feed</h2>
      {!events?.length ? (
        <EmptyState
          icon={<Activity className="h-5 w-5" />}
          title="No updates yet"
          body="Goals, points and key moments show up here live."
        />
      ) : (
        <ol className="space-y-2">
          {events.map((e) => (
            <li
              key={e.id}
              className={cn(
                "flex gap-4 rounded-xl border border-border bg-card px-4 py-3",
                e.side === "away" && "flex-row-reverse text-right",
              )}
            >
              <span className="w-12 shrink-0 font-display font-bold text-primary">
                {e.minute ? `${e.minute}'` : "•"}
              </span>
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {e.kind}
                  {e.side && e.side !== "draw"
                    ? ` · ${e.side === "home" ? m.home_name : m.away_name}`
                    : ""}
                </div>
                {e.description && <div className="mt-0.5">{e.description}</div>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Entrant({
  name,
  college,
  won,
}: {
  name: string | null;
  college: string | null;
  won: boolean;
}) {
  return (
    <div className="min-w-0">
      <div className={cn("text-lg font-bold md:text-2xl", won && "text-primary")}>
        {name ?? "TBD"}
      </div>
      {college && college !== name && (
        <div className="mt-1 text-xs text-muted-foreground">{college}</div>
      )}
    </div>
  );
}

function Predictions({ m }: { m: MatchCard }) {
  const { user } = useSession();
  const { data: mine } = useMyPrediction(m.id, user?.id);
  const { data: totals } = usePredictionTotals(m.id);
  const predict = usePredict(m.id, user?.id);
  const open = m.status === "scheduled";
  const total = (totals?.home ?? 0) + (totals?.away ?? 0) + (totals?.draw ?? 0);
  const opts: { side: Side; label: string }[] = [
    { side: "home", label: m.home_name ?? "Home" },
    { side: "draw", label: "Draw" },
    { side: "away", label: m.away_name ?? "Away" },
  ];
  return (
    <div className="mt-8 rounded-3xl border border-border bg-card p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold">Who wins?</h2>
        <span className="text-xs text-muted-foreground">
          {total} fan {total === 1 ? "vote" : "votes"}
          {!open && " · voting closed"}
        </span>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {opts.map((o) => {
          const n = totals?.[o.side] ?? 0;
          const pct = total ? Math.round((n / total) * 100) : 0;
          return (
            <button
              key={o.side}
              disabled={!open || predict.isPending}
              onClick={() => {
                if (!user) {
                  toast("Sign in to vote", {
                    action: {
                      label: "Sign in",
                      onClick: () => (window.location.href = "/account"),
                    },
                  });
                  return;
                }
                predict.mutate(o.side, { onError: (e) => toast.error(e.message) });
              }}
              className={cn(
                "relative overflow-hidden rounded-xl border px-4 py-3 text-left transition-colors disabled:cursor-default",
                mine === o.side ? "border-primary" : "border-border hover:border-primary/50",
              )}
            >
              <span
                className="absolute inset-y-0 left-0 bg-primary/15"
                style={{ width: `${pct}%` }}
              />
              <span className="relative flex justify-between gap-2 text-sm">
                <span className="truncate font-semibold">{o.label}</span>
                <span className="tabular-nums text-muted-foreground">{pct}%</span>
              </span>
            </button>
          );
        })}
      </div>
      {!user && open && (
        <p className="mt-3 text-xs text-muted-foreground">
          <Link to="/account" className="text-primary hover:underline">
            Sign in
          </Link>{" "}
          to cast your vote.
        </p>
      )}
    </div>
  );
}
