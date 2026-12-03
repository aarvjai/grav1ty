import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyState, Pill } from "./site";
import type { MatchCard as Match, MatchStatus } from "@/lib/api";

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

export function StatusBadge({ status, period }: { status: MatchStatus; period?: string | null }) {
  if (status === "live") return <Pill live>{period || "Live"}</Pill>;
  if (status === "completed")
    return (
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        FT
      </span>
    );
  if (status === "postponed" || status === "cancelled")
    return (
      <span className="text-xs font-semibold uppercase tracking-wider text-destructive">
        {status}
      </span>
    );
  return null;
}

function Side({
  name,
  college,
  won,
  align,
}: {
  name: string | null;
  college: string | null;
  won: boolean;
  align: "left" | "right";
}) {
  return (
    <div className={cn("min-w-0 flex-1", align === "right" && "text-right")}>
      <div className={cn("truncate font-semibold", won && "text-primary")}>{name ?? "TBD"}</div>
      {college && college !== name && (
        <div className="truncate text-xs text-muted-foreground">{college}</div>
      )}
    </div>
  );
}

export function MatchRow({ m }: { m: Match }) {
  const showScore = m.status === "live" || m.status === "completed";
  return (
    <Link
      to="/match/$id"
      params={{ id: m.id }}
      className={cn(
        "block rounded-2xl border bg-card p-5 transition-colors hover:border-primary/50",
        m.status === "live" ? "border-live/40" : "border-border",
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span className="truncate">
          <span className="font-semibold text-foreground">{m.sport_name}</span>
          {m.round && <> · {m.round}</>}
        </span>
        <StatusBadge status={m.status} period={m.period} />
      </div>
      <div className="flex items-center gap-4">
        <Side name={m.home_name} college={m.home_college} won={m.winner === "home"} align="left" />
        <div className="shrink-0 text-center font-display text-2xl font-bold tabular-nums">
          {showScore ? (
            <>
              {m.home_score}
              <span className="mx-1.5 text-muted-foreground">–</span>
              {m.away_score}
            </>
          ) : (
            <span className="text-sm font-semibold text-muted-foreground">
              {new Date(m.scheduled_at).toLocaleTimeString("en-IN", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </span>
          )}
        </div>
        <Side name={m.away_name} college={m.away_college} won={m.winner === "away"} align="right" />
      </div>
      {(m.score_detail || m.venue_name || !showScore) && (
        <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
          <span>{m.score_detail}</span>
          <span>
            {[!showScore && fmtTime(m.scheduled_at), m.venue_name].filter(Boolean).join(" · ")}
          </span>
        </div>
      )}
    </Link>
  );
}

/** Groups matches by day, FotMob-style. */
export function MatchList({
  matches,
  loading,
  empty,
  groupByDay = true,
  className,
}: {
  matches: Match[] | undefined;
  loading?: boolean;
  empty: { icon: ReactNode; title: string; body: string };
  groupByDay?: boolean;
  className?: string;
}) {
  if (loading && !matches?.length)
    return (
      <div className="grid place-items-center py-16 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  if (!matches?.length) return <EmptyState {...empty} />;
  if (!groupByDay)
    return (
      <div className={cn("grid gap-3", className)}>
        {matches.map((m) => (
          <MatchRow key={m.id} m={m} />
        ))}
      </div>
    );
  const days = new Map<string, Match[]>();
  for (const m of matches) {
    const d = new Date(m.scheduled_at).toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    days.set(d, [...(days.get(d) ?? []), m]);
  }
  return (
    <div className={cn("space-y-8", className)}>
      {[...days].map(([day, ms]) => (
        <div key={day}>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            {day}
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {ms.map((m) => (
              <MatchRow key={m.id} m={m} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SportFilter({
  value,
  onChange,
  sports,
}: {
  value: string;
  onChange: (v: string) => void;
  sports: { slug: string; name: string }[];
}) {
  const all = [{ slug: "", name: "All sports" }, ...sports];
  return (
    <div className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-1">
      {all.map((s) => (
        <button
          key={s.slug}
          onClick={() => onChange(s.slug)}
          className={cn(
            "shrink-0 rounded-full border px-4 py-1.5 text-sm transition-colors",
            value === s.slug
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border text-muted-foreground hover:text-foreground",
          )}
        >
          {s.name}
        </button>
      ))}
    </div>
  );
}
