// Data layer: React Query hooks over Supabase. When the backend isn't configured,
// reads fall back to the static content in data.ts so the site keeps working.
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { realtime, supabase } from "./supabase";
import {
  ANNOUNCEMENTS,
  SPORTS,
  TOURNAMENTS,
  type Announcement,
  type Sport,
  type Tournament,
} from "./data";

// ---------------------------------------------------------------------------
// Row types (mirror supabase/migrations)
// ---------------------------------------------------------------------------
export type MatchStatus = "scheduled" | "live" | "completed" | "postponed" | "cancelled";
export type Side = "home" | "away" | "draw";
export type Role = "fan" | "scorekeeper" | "admin";
export type FollowTarget = "team" | "athlete" | "sport" | "college";

export type MatchCard = {
  id: string;
  tournament_slug: string;
  sport_slug: string;
  sport_name: string;
  round: string | null;
  venue_name: string | null;
  scheduled_at: string;
  status: MatchStatus;
  home_name: string | null;
  away_name: string | null;
  home_college: string | null;
  away_college: string | null;
  home_team_id: string | null;
  away_team_id: string | null;
  home_athlete_id: string | null;
  away_athlete_id: string | null;
  home_score: number;
  away_score: number;
  score_detail: string | null;
  period: string | null;
  winner: Side | null;
  updated_at: string;
};

export type MatchEvent = {
  id: string;
  match_id: string;
  minute: string | null;
  kind: string;
  side: Side | null;
  description: string | null;
  created_at: string;
};

export type Team = {
  id: string;
  name: string;
  sport_slug: string;
  gender: string | null;
  college: { id: string; name: string; short_name: string | null } | null;
};

export type Athlete = {
  id: string;
  slug: string;
  full_name: string;
  photo_url: string | null;
  bio: string | null;
  college: { name: string; short_name: string | null } | null;
};

export type Standing = {
  sport_slug: string;
  team_id: string;
  team_name: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  scored: number;
  conceded: number;
  points: number;
};

export type Profile = {
  id: string;
  display_name: string | null;
  role: Role;
  college_id: string | null;
};

type TournamentRow = {
  slug: string;
  name: string;
  level: string;
  host: string;
  city: string;
  start_date: string;
  end_date: string;
  status: Tournament["status"];
  tournament_sports: { sport_slug: string }[] | null;
};

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------------------------------------------------------------------------
// Public reads
// ---------------------------------------------------------------------------
export function useSports() {
  return useQuery({
    queryKey: ["sports"],
    queryFn: async (): Promise<Sport[]> => {
      if (!supabase) return SPORTS;
      return must(await supabase.from("sports").select("slug,name,format").order("position"));
    },
    placeholderData: SPORTS,
  });
}

export function useTournaments() {
  return useQuery({
    queryKey: ["tournaments"],
    queryFn: async (): Promise<Tournament[]> => {
      if (!supabase) return TOURNAMENTS;
      const rows = must(
        await supabase
          .from("tournaments")
          .select("*, tournament_sports(sport_slug)")
          .order("featured", { ascending: false })
          .order("start_date"),
      ) as TournamentRow[];
      return rows.map((r) => ({
        slug: r.slug,
        name: r.name,
        level: r.level,
        host: r.host,
        city: r.city,
        startDate: r.start_date,
        endDate: r.end_date,
        status: r.status,
        sports: (r.tournament_sports ?? []).map((s) => s.sport_slug),
      }));
    },
    placeholderData: TOURNAMENTS,
  });
}

export function useNews(limit?: number) {
  return useQuery({
    queryKey: ["news", limit],
    queryFn: async (): Promise<Announcement[]> => {
      if (!supabase) return limit ? ANNOUNCEMENTS.slice(0, limit) : ANNOUNCEMENTS;
      let q = supabase
        .from("news")
        .select("id,tag,title,body,published_at")
        .order("published_at", { ascending: false });
      if (limit) q = q.limit(limit);
      const rows = must(await q) as {
        id: string;
        tag: string;
        title: string;
        body: string;
        published_at: string;
      }[];
      return rows.map((r) => ({
        id: r.id,
        tag: r.tag,
        title: r.title,
        body: r.body,
        date: r.published_at,
      }));
    },
    placeholderData: ANNOUNCEMENTS,
  });
}

type MatchFilter = {
  status?: MatchStatus | MatchStatus[] | undefined;
  sport?: string | undefined;
  limit?: number | undefined;
  teamIds?: string[] | undefined;
};

export function useMatches(f: MatchFilter = {}) {
  const statuses = f.status ? ([] as MatchStatus[]).concat(f.status) : undefined;
  const latestFirst = statuses?.length === 1 && statuses[0] === "completed";
  return useQuery({
    queryKey: ["matches", statuses, f.sport, f.limit, f.teamIds],
    queryFn: async (): Promise<MatchCard[]> => {
      if (!supabase) return [];
      let q = supabase
        .from("match_cards")
        .select("*")
        .order("scheduled_at", { ascending: !latestFirst });
      if (statuses) q = q.in("status", statuses);
      if (f.sport) q = q.eq("sport_slug", f.sport);
      if (f.teamIds?.length) {
        const ids = f.teamIds.join(",");
        q = q.or(`home_team_id.in.(${ids}),away_team_id.in.(${ids})`);
      }
      if (f.limit) q = q.limit(f.limit);
      return must(await q) as MatchCard[];
    },
    // Live views also poll as a safety net in case the realtime socket drops.
    refetchInterval: statuses?.includes("live") ? 15_000 : false,
  });
}

export function useMatch(id: string) {
  return useQuery({
    queryKey: ["match", id],
    queryFn: async (): Promise<MatchCard | null> => {
      if (!supabase) return null;
      return must(
        await supabase.from("match_cards").select("*").eq("id", id).maybeSingle(),
      ) as MatchCard | null;
    },
    // Polling fallback for networks where the realtime socket is blocked
    refetchInterval: (q) => (q.state.data?.status === "live" ? 10_000 : false),
  });
}

export function useMatchEvents(matchId: string, live = false) {
  return useQuery({
    queryKey: ["match-events", matchId],
    queryFn: async (): Promise<MatchEvent[]> => {
      if (!supabase) return [];
      return must(
        await supabase
          .from("match_events")
          .select("*")
          .eq("match_id", matchId)
          .order("created_at", { ascending: false }),
      ) as MatchEvent[];
    },
    refetchInterval: live ? 10_000 : false,
  });
}

export function useTeams(sport?: string) {
  return useQuery({
    queryKey: ["teams", sport],
    queryFn: async (): Promise<Team[]> => {
      if (!supabase) return [];
      let q = supabase
        .from("teams")
        .select("id,name,sport_slug,gender,college:colleges(id,name,short_name)")
        .order("name");
      if (sport) q = q.eq("sport_slug", sport);
      return must(await q) as unknown as Team[];
    },
  });
}

export function useAthletes() {
  return useQuery({
    queryKey: ["athletes"],
    queryFn: async (): Promise<Athlete[]> => {
      if (!supabase) return [];
      return must(
        await supabase
          .from("athletes")
          .select("id,slug,full_name,photo_url,bio,college:colleges(name,short_name)")
          .order("full_name"),
      ) as unknown as Athlete[];
    },
  });
}

export function useStandings(sport: string) {
  return useQuery({
    queryKey: ["standings", sport],
    queryFn: async (): Promise<Standing[]> => {
      if (!supabase) return [];
      return must(
        await supabase
          .from("standings")
          .select("*")
          .eq("sport_slug", sport)
          .order("points", { ascending: false })
          .order("won", { ascending: false }),
      ) as Standing[];
    },
  });
}

export function usePredictionTotals(matchId: string) {
  return useQuery({
    queryKey: ["prediction-totals", matchId],
    queryFn: async () => {
      if (!supabase) return { home: 0, away: 0, draw: 0 };
      const row = must(
        await supabase
          .from("prediction_totals")
          .select("home,away,draw")
          .eq("match_id", matchId)
          .maybeSingle(),
      ) as { home: number; away: number; draw: number } | null;
      return row ?? { home: 0, away: 0, draw: 0 };
    },
  });
}

// ---------------------------------------------------------------------------
// Realtime — refresh match queries the instant a scorekeeper saves
// ---------------------------------------------------------------------------
export function useLiveUpdates(matchId?: string) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!realtime) return;
    const sb = realtime;
    const ch = sb
      .channel(`live-${matchId ?? "all"}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "matches",
          ...(matchId ? { filter: `id=eq.${matchId}` } : {}),
        },
        () => {
          qc.invalidateQueries({ queryKey: ["matches"] });
          if (matchId) qc.invalidateQueries({ queryKey: ["match", matchId] });
          qc.invalidateQueries({ queryKey: ["standings"] });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "match_events",
          ...(matchId ? { filter: `match_id=eq.${matchId}` } : {}),
        },
        () => matchId && qc.invalidateQueries({ queryKey: ["match-events", matchId] }),
      )
      .subscribe();
    return () => {
      sb.removeChannel(ch);
    };
  }, [qc, matchId]);
}

// ---------------------------------------------------------------------------
// Auth & fan features
// ---------------------------------------------------------------------------
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabase);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return { session, user: session?.user ?? null, ready };
}

export function useProfile(userId?: string) {
  return useQuery({
    queryKey: ["profile", userId],
    enabled: !!supabase && !!userId,
    queryFn: async (): Promise<Profile | null> =>
      must(
        await supabase!
          .from("profiles")
          .select("id,display_name,role,college_id")
          .eq("id", userId!)
          .maybeSingle(),
      ) as Profile | null,
  });
}

export function useFollows(userId?: string) {
  return useQuery({
    queryKey: ["follows", userId],
    enabled: !!supabase && !!userId,
    queryFn: async () =>
      must(await supabase!.from("follows").select("target_type,target_id")) as {
        target_type: FollowTarget;
        target_id: string;
      }[],
  });
}

export function useToggleFollow(userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ type, id, on }: { type: FollowTarget; id: string; on: boolean }) => {
      if (!supabase || !userId) throw new Error("Sign in to follow");
      if (on) must(await supabase.from("follows").insert({ target_type: type, target_id: id }));
      else
        must(
          await supabase
            .from("follows")
            .delete()
            .match({ user_id: userId, target_type: type, target_id: id }),
        );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["follows", userId] }),
  });
}

export function useMyPrediction(matchId: string, userId?: string) {
  return useQuery({
    queryKey: ["my-prediction", matchId, userId],
    enabled: !!supabase && !!userId,
    queryFn: async () => {
      const r = must(
        await supabase!.from("predictions").select("pick").eq("match_id", matchId).maybeSingle(),
      ) as { pick: Side } | null;
      return r?.pick ?? null;
    },
  });
}

export function usePredict(matchId: string, userId?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (pick: Side) => {
      if (!supabase || !userId) throw new Error("Sign in to predict");
      must(await supabase.from("predictions").upsert({ match_id: matchId, pick, user_id: userId }));
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ["my-prediction", matchId] });
      qc.invalidateQueries({ queryKey: ["prediction-totals", matchId] });
    },
  });
}

// ---------------------------------------------------------------------------
// Scorekeeper / admin writes (RLS enforces roles server-side)
// ---------------------------------------------------------------------------
export function useUpdateMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      ...patch
    }: { id: string } & Partial<
      Pick<MatchCard, "status" | "home_score" | "away_score" | "period" | "score_detail">
    >) => {
      if (!supabase) throw new Error("Backend not configured");
      const rows = must(
        await supabase.from("matches").update(patch).eq("id", id).select("id"),
      ) as unknown[];
      if (!rows.length)
        throw new Error("Not allowed — your account needs the scorekeeper or admin role");
    },
    onSettled: (_d, _e, v) => {
      qc.invalidateQueries({ queryKey: ["matches"] });
      qc.invalidateQueries({ queryKey: ["match", v.id] });
    },
  });
}

export function useAddEvent(matchId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (e: {
      minute?: string | undefined;
      kind: string;
      side?: Side | undefined;
      description?: string | undefined;
    }) => {
      if (!supabase) throw new Error("Backend not configured");
      must(await supabase.from("match_events").insert({ match_id: matchId, ...e }));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["match-events", matchId] }),
  });
}

export function useCreateMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (m: {
      tournament_slug: string;
      sport_slug: string;
      round?: string | undefined;
      scheduled_at: string;
      home_team_id: string;
      away_team_id: string;
    }) => {
      if (!supabase) throw new Error("Backend not configured");
      must(await supabase.from("matches").insert(m));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["matches"] }),
  });
}

export function useCreateTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (t: {
      collegeName: string;
      sport_slug: string;
      tournament_slug: string;
      gender: string;
    }) => {
      if (!supabase) throw new Error("Backend not configured");
      const slug = t.collegeName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      const college = must(
        await supabase
          .from("colleges")
          .upsert({ slug, name: t.collegeName }, { onConflict: "slug" })
          .select("id,name")
          .single(),
      ) as { id: string; name: string };
      must(
        await supabase.from("teams").insert({
          college_id: college.id,
          sport_slug: t.sport_slug,
          tournament_slug: t.tournament_slug,
          gender: t.gender,
          name: college.name,
        }),
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["teams"] }),
  });
}
