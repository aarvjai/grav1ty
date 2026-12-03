import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Calendar, MapPin } from "lucide-react";
import { formatRange, type Tournament, type Announcement } from "@/lib/data";
import { useSports } from "@/lib/api";
import { Pill } from "./site";
import kreedotsavImg from "@/assets/kreedotsav.jpg";
import kreedotsavLight from "@/assets/kreedotsav-light.jpg";

export function SportsGrid() {
  const { data: sports = [] } = useSports();
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {sports.map((s, i) => (
        <div
          key={s.slug}
          className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-1 hover:border-primary/50"
        >
          <div className="text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")} · {s.format}</div>
          <div className="mt-8 flex items-end justify-between">
            <span className="font-display text-lg font-semibold">{s.name}</span>
            <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-colors group-hover:text-primary" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TournamentCard({ t }: { t: Tournament }) {
  return (
    <div className="group relative overflow-hidden rounded-3xl border border-border bg-card text-foreground">
      <img src={kreedotsavImg} alt={t.name} width={1600} height={912} loading="lazy"
        className="hidden h-80 w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105 md:h-[28rem] dark:block" />
      <img src={kreedotsavLight} alt={t.name} width={1600} height={912} loading="lazy"
        className="h-80 w-full object-cover transition-transform duration-700 group-hover:scale-105 md:h-[28rem] dark:hidden" />
      <div className="bg-fade absolute inset-0" />
      <div className="absolute inset-x-0 bottom-0 p-6 md:p-10">
        <div className="mb-4 flex flex-wrap gap-2">
          <Pill>Featured</Pill>
          <Pill>{t.level}</Pill>
        </div>
        <h3 className="text-3xl font-bold md:text-5xl">{t.name}</h3>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" />{formatRange(t.startDate, t.endDate)}</span>
          <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-primary" />{t.host}, {t.city}</span>
          <span>{t.sports.length} sports</span>
        </div>
      </div>
    </div>
  );
}

export function AnnouncementCard({ a }: { a: Announcement }) {
  return (
    <article className="flex flex-col rounded-2xl border border-border bg-card p-6 transition-colors hover:border-primary/40">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="font-semibold uppercase tracking-wider text-primary">{a.tag}</span>
        <time>{new Date(a.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</time>
      </div>
      <h3 className="mt-5 text-lg font-semibold leading-snug">{a.title}</h3>
      <p className="mt-3 text-sm text-muted-foreground">{a.body}</p>
    </article>
  );
}

export function ViewAll({ to, label }: { to: "/tournaments" | "/live" | "/fixtures" | "/athletes" | "/news" | "/teams"; label: string }) {
  return (
    <Link to={to} className="flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
      {label} <ArrowUpRight className="h-4 w-4" />
    </Link>
  );
}
