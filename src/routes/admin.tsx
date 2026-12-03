import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus, ShieldAlert, Radio } from "lucide-react";
import { toast } from "sonner";
import { PageHero, Section, EmptyState, Pill } from "@/components/site";
import { fmtTime } from "@/components/match";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SignIn } from "@/components/auth";
import { supabase } from "@/lib/supabase";
import {
  useAddEvent,
  useCreateMatch,
  useCreateTeam,
  useLiveUpdates,
  useMatches,
  useProfile,
  useSession,
  useSports,
  useTeams,
  useTournaments,
  useUpdateMatch,
  type MatchCard,
  type MatchStatus,
  type Side,
} from "@/lib/api";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Scorekeeper console — GRAVITY" }, { name: "robots", content: "noindex" }],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { user, ready } = useSession();
  const { data: profile, isLoading } = useProfile(user?.id);
  if (!supabase)
    return (
      <div className="mx-auto max-w-xl px-5 pt-20">
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" />}
          title="Backend not connected"
          body="Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to use the console."
        />
      </div>
    );
  if (!ready || (user && isLoading)) return null;
  if (!user) return <SignIn title="Scorekeeper sign-in." />;
  const role = profile?.role;
  if (role !== "admin" && role !== "scorekeeper")
    return (
      <div className="mx-auto max-w-xl px-5 pt-20">
        <EmptyState
          icon={<ShieldAlert className="h-5 w-5" />}
          title="No scorekeeper access"
          body="Ask a GRAVITY admin to give your account the scorekeeper role."
        />
      </div>
    );
  return <Console isAdmin={role === "admin"} />;
}

function Console({ isAdmin }: { isAdmin: boolean }) {
  const { data: matches } = useMatches({ status: ["live", "scheduled", "postponed"] });
  useLiveUpdates();
  return (
    <>
      <PageHero
        eyebrow="Scorekeeper console"
        title="Run the scoreboard."
        sub="Every change here reaches fans' screens instantly."
      />
      <Section title="Matches">
        {!matches?.length ? (
          <EmptyState
            icon={<Radio className="h-5 w-5" />}
            title="No open matches"
            body={isAdmin ? "Create a fixture below." : "An admin needs to publish fixtures first."}
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {matches.map((m) => (
              <ScoreCard key={m.id} m={m} />
            ))}
          </div>
        )}
      </Section>
      {isAdmin && (
        <div className="mx-auto grid max-w-7xl gap-6 px-5 pt-16 lg:grid-cols-2">
          <NewTeam />
          <NewMatch />
        </div>
      )}
    </>
  );
}

function ScoreCard({ m }: { m: MatchCard }) {
  const update = useUpdateMatch();
  const addEvent = useAddEvent(m.id);
  const [period, setPeriod] = useState(m.period ?? "");
  const [detail, setDetail] = useState(m.score_detail ?? "");
  const [note, setNote] = useState({
    minute: "",
    kind: "goal",
    side: "home" as Side,
    description: "",
  });
  const save = (patch: Parameters<typeof update.mutate>[0]) =>
    update.mutate(patch, { onError: (e) => toast.error(e.message) });
  const bump = (side: "home" | "away", d: number) => {
    const key = side === "home" ? "home_score" : "away_score";
    save({ id: m.id, [key]: Math.max(0, m[key] + d) });
  };
  const setStatus = (status: MatchStatus) => save({ id: m.id, status });
  return (
    <div className="rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>
          <b className="text-foreground">{m.sport_name}</b>
          {m.round && ` · ${m.round}`} · {fmtTime(m.scheduled_at)}
        </span>
        {m.status === "live" ? (
          <Pill live>Live</Pill>
        ) : (
          <span className="uppercase">{m.status}</span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <ScoreSide
          name={m.home_name}
          score={m.home_score}
          onMinus={() => bump("home", -1)}
          onPlus={() => bump("home", 1)}
        />
        <span className="text-muted-foreground">–</span>
        <ScoreSide
          name={m.away_name}
          score={m.away_score}
          onMinus={() => bump("away", -1)}
          onPlus={() => bump("away", 1)}
        />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Input
          placeholder="Period (2nd half, Set 3)"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
          onBlur={() => period !== (m.period ?? "") && save({ id: m.id, period })}
        />
        <Input
          placeholder="Set scores (21-18, 19-21)"
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
          onBlur={() =>
            detail !== (m.score_detail ?? "") && save({ id: m.id, score_detail: detail })
          }
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {m.status !== "live" && (
          <Button size="sm" onClick={() => setStatus("live")}>
            Start
          </Button>
        )}
        {m.status === "live" && (
          <Button
            size="sm"
            onClick={() =>
              confirm(`End match ${m.home_score}–${m.away_score}?`) && setStatus("completed")
            }
          >
            Full time
          </Button>
        )}
        {m.status === "scheduled" && (
          <Button size="sm" variant="outline" onClick={() => setStatus("postponed")}>
            Postpone
          </Button>
        )}
      </div>
      <form
        className="mt-4 grid grid-cols-[4rem_1fr] gap-2 border-t border-border pt-4 sm:grid-cols-[4rem_6rem_6rem_1fr_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          addEvent.mutate(
            {
              minute: note.minute || undefined,
              kind: note.kind,
              side: note.side,
              description: note.description || undefined,
            },
            {
              onSuccess: () => setNote({ ...note, minute: "", description: "" }),
              onError: (err) => toast.error(err.message),
            },
          );
        }}
      >
        <Input
          placeholder="Min"
          value={note.minute}
          onChange={(e) => setNote({ ...note, minute: e.target.value })}
        />
        <select
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          value={note.kind}
          onChange={(e) => setNote({ ...note, kind: e.target.value })}
        >
          {["goal", "point", "raid", "card", "sub", "note"].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <select
          className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          value={note.side}
          onChange={(e) => setNote({ ...note, side: e.target.value as Side })}
        >
          <option value="home">{m.home_name ?? "Home"}</option>
          <option value="away">{m.away_name ?? "Away"}</option>
        </select>
        <Input
          placeholder="What happened?"
          value={note.description}
          onChange={(e) => setNote({ ...note, description: e.target.value })}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          className="h-9"
          disabled={addEvent.isPending}
        >
          Post
        </Button>
      </form>
    </div>
  );
}

function ScoreSide({
  name,
  score,
  onMinus,
  onPlus,
}: {
  name: string | null;
  score: number;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <div className="text-center">
      <div className="truncate text-sm font-semibold">{name ?? "TBD"}</div>
      <div className="mt-2 flex items-center justify-center gap-2">
        <Button size="icon" variant="outline" onClick={onMinus} aria-label="Minus one">
          <Minus />
        </Button>
        <span className="w-12 font-display text-3xl font-bold tabular-nums">{score}</span>
        <Button size="icon" onClick={onPlus} aria-label="Plus one">
          <Plus />
        </Button>
      </div>
    </div>
  );
}

const selectCls = "h-9 w-full rounded-md border border-input bg-background px-2 text-sm";

function NewTeam() {
  const { data: sports } = useSports();
  const { data: tournaments } = useTournaments();
  const create = useCreateTeam();
  const [f, setF] = useState({ collegeName: "", sport_slug: "football", gender: "men" });
  return (
    <form
      className="space-y-3 rounded-2xl border border-border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        create.mutate(
          { ...f, tournament_slug: tournaments?.[0]?.slug ?? "kreedotsav-2026" },
          {
            onSuccess: () => {
              toast.success("Team added");
              setF({ ...f, collegeName: "" });
            },
            onError: (err) => toast.error(err.message),
          },
        );
      }}
    >
      <h3 className="text-lg font-bold">Add a team</h3>
      <Input
        placeholder="College name"
        value={f.collegeName}
        onChange={(e) => setF({ ...f, collegeName: e.target.value })}
        required
      />
      <div className="grid grid-cols-2 gap-2">
        <select
          className={selectCls}
          value={f.sport_slug}
          onChange={(e) => setF({ ...f, sport_slug: e.target.value })}
        >
          {sports?.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          className={selectCls}
          value={f.gender}
          onChange={(e) => setF({ ...f, gender: e.target.value })}
        >
          <option value="men">Men</option>
          <option value="women">Women</option>
          <option value="mixed">Mixed</option>
        </select>
      </div>
      <Button type="submit" disabled={create.isPending}>
        Add team
      </Button>
    </form>
  );
}

function NewMatch() {
  const { data: sports } = useSports();
  const { data: tournaments } = useTournaments();
  const [sport, setSport] = useState("football");
  const { data: teams } = useTeams(sport);
  const create = useCreateMatch();
  const [f, setF] = useState({ home: "", away: "", round: "", at: "2026-12-09T09:00" });
  return (
    <form
      className="space-y-3 rounded-2xl border border-border bg-card p-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!f.home || !f.away || f.home === f.away) {
          toast.error("Pick two different teams");
          return;
        }
        create.mutate(
          {
            tournament_slug: tournaments?.[0]?.slug ?? "kreedotsav-2026",
            sport_slug: sport,
            round: f.round || undefined,
            scheduled_at: new Date(f.at).toISOString(),
            home_team_id: f.home,
            away_team_id: f.away,
          },
          {
            onSuccess: () => toast.success("Fixture published"),
            onError: (err) => toast.error(err.message),
          },
        );
      }}
    >
      <h3 className="text-lg font-bold">Publish a fixture</h3>
      <select
        className={selectCls}
        value={sport}
        onChange={(e) => {
          setSport(e.target.value);
          setF({ ...f, home: "", away: "" });
        }}
      >
        {sports?.map((s) => (
          <option key={s.slug} value={s.slug}>
            {s.name}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-2">
        {(["home", "away"] as const).map((side) => (
          <select
            key={side}
            className={selectCls}
            value={f[side]}
            onChange={(e) => setF({ ...f, [side]: e.target.value })}
            required
          >
            <option value="">{side === "home" ? "Home team" : "Away team"}</option>
            {teams?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
                {t.gender ? ` (${t.gender})` : ""}
              </option>
            ))}
          </select>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input
          placeholder="Round (Group A, Final)"
          value={f.round}
          onChange={(e) => setF({ ...f, round: e.target.value })}
        />
        <Input
          type="datetime-local"
          value={f.at}
          onChange={(e) => setF({ ...f, at: e.target.value })}
          required
        />
      </div>
      <Button type="submit" disabled={create.isPending}>
        Publish fixture
      </Button>
    </form>
  );
}
