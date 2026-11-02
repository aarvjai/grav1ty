// Static content layer. Shapes mirror future database tables so pages can
// swap these exports for queries without UI changes.

export type Sport = { slug: string; name: string; format: "Team" | "Individual" | "Mind" };

export const SPORTS: Sport[] = [
  { slug: "badminton", name: "Badminton", format: "Individual" },
  { slug: "basketball", name: "Basketball", format: "Team" },
  { slug: "chess", name: "Chess", format: "Mind" },
  { slug: "football", name: "Football", format: "Team" },
  { slug: "handball", name: "Handball", format: "Team" },
  { slug: "kabaddi", name: "Kabaddi", format: "Team" },
  { slug: "kho-kho", name: "Kho-Kho", format: "Team" },
  { slug: "table-tennis", name: "Table Tennis", format: "Individual" },
  { slug: "throwball", name: "Throwball", format: "Team" },
  { slug: "tennis", name: "Tennis", format: "Individual" },
  { slug: "volleyball", name: "Volleyball", format: "Team" },
];

export type Tournament = {
  slug: string;
  name: string;
  level: string;
  host: string;
  city: string;
  startDate: string;
  endDate: string;
  status: "upcoming" | "live" | "completed";
  sports: string[];
};

export const TOURNAMENTS: Tournament[] = [
  {
    slug: "kreedotsav-2026",
    name: "KREEDOTSAV 2026",
    level: "State-level Inter-Collegiate",
    host: "B.M.S. College of Engineering",
    city: "Bengaluru",
    startDate: "2026-12-09",
    endDate: "2026-12-13",
    status: "upcoming",
    sports: SPORTS.map((s) => s.slug),
  },
];

export const FEATURED: Tournament = TOURNAMENTS[0]!;

export type Announcement = { id: string; date: string; title: string; body: string; tag: string };

export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: "a1",
    date: "2026-11-02",
    tag: "KREEDOTSAV 2026",
    title: "KREEDOTSAV 2026 confirmed for December 9–13",
    body: "B.M.S. College of Engineering, Bengaluru will host the state-level inter-collegiate fest across 11 sports.",
  },
  {
    id: "a2",
    date: "2026-11-02",
    tag: "Platform",
    title: "GRAVITY launches as the official platform",
    body: "Fixtures, results, teams and athlete profiles for KREEDOTSAV 2026 will be published here.",
  },
];

// Matches, results, teams and athletes are not published yet.
export const LIVE_MATCHES: never[] = [];
export const RESULTS: never[] = [];

export const formatRange = (a: string, b: string) => {
  const o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  const s = new Date(a).toLocaleDateString("en-IN", o);
  const e = new Date(b).toLocaleDateString("en-IN", { ...o, year: "numeric" });
  return `${s} – ${e}`;
};
