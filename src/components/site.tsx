import { Link, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { Menu, X, Sun, Moon, ArrowLeft, UserRound } from "lucide-react";
import wordmark from "@/assets/gravity-wordmark.png";
import { cn } from "@/lib/utils";

export const NAV = [
  { to: "/tournaments", label: "Tournaments" },
  { to: "/live", label: "Live Scores" },
  { to: "/teams", label: "Teams" },
  { to: "/athletes", label: "Athletes" },
  { to: "/fixtures", label: "Fixtures & Results" },
  { to: "/news", label: "News & Media" },
] as const;


export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <img src={wordmark} alt="GRAVITY" width={511} height={130} className="h-9 w-auto invert dark:invert-0" />
    </Link>
  );
}

export function Header() {
  const [open, setOpen] = useState(false);
  const isHome = useLocation({ select: (l) => l.pathname === "/" });
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    const on = () => setAtTop(window.scrollY < 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={cn("sticky top-0 z-50", isHome && atTop && !open ? "bg-transparent transition-colors" : "border-b border-border bg-background/80 backdrop-blur-xl")}>
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5">
        {isHome ? <span className="w-9" /> : (
          <Link to="/" aria-label="Back to home"
            className="grid h-10 w-10 place-items-center rounded-full border border-border text-foreground transition-colors hover:border-primary hover:text-primary">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        )}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "text-primary" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
        <ThemeToggle />
        <Link to="/account" aria-label="My GRAVITY"
          className="grid h-9 w-9 place-items-center rounded-full border border-border text-foreground transition-colors hover:border-primary hover:text-primary">
          <UserRound className="h-4 w-4" />
        </Link>
        <button className="lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? <X /> : <Menu />}
        </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-border px-5 py-4 lg:hidden">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              className="block py-3 font-display text-lg"
              activeProps={{ className: "text-primary" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-32 border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            The force behind sports. One platform for athletes, colleges, teams and tournaments.
          </p>
        </div>
        <div className="space-y-2 text-sm">
          {NAV.slice(0, 3).map((n) => (
            <Link key={n.to} to={n.to} className="block text-muted-foreground hover:text-primary">{n.label}</Link>
          ))}
        </div>
        <div className="space-y-2 text-sm">
          {NAV.slice(3).map((n) => (
            <Link key={n.to} to={n.to} className="block text-muted-foreground hover:text-primary">{n.label}</Link>
          ))}
        </div>
      </div>
      <div className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © 2026 GRAVITY. All rights reserved.
      </div>
    </footer>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.25em] text-primary">
      <span className="h-px w-6 bg-primary" />
      {children}
    </div>
  );
}

export function Section({ eyebrow, title, action, children, className }: {
  eyebrow?: string; title: string; action?: ReactNode; children: ReactNode; className?: string;
}) {
  return (
    <section className={cn("mx-auto max-w-7xl px-5 pt-24", className)}>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
          <h2 className="text-3xl font-bold md:text-4xl">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PageHero({ eyebrow, title, sub }: { eyebrow: string; title: string; sub: string }) {
  return (
    <div className="relative overflow-hidden border-b border-border">
      <div className="grid-lines absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-20 animate-rise">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="text-4xl font-bold md:text-6xl">{title}</h1>
        <p className="mt-5 max-w-xl text-muted-foreground">{sub}</p>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center">
      <div className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-full bg-secondary text-primary">{icon}</div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{body}</p>
    </div>
  );
}

export function Pill({ children, live }: { children: ReactNode; live?: boolean }) {
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider",
      live ? "border-live/40 text-live" : "border-primary/30 text-primary",
    )}>
      {live && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-live" />}
      {children}
    </span>
  );
}

export function ThemeToggle() {
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", dark ? "dark" : "light");
  };
  return (
    <button onClick={toggle} aria-label="Toggle dark mode"
      className="grid h-9 w-9 place-items-center rounded-full border border-border text-foreground transition-colors hover:border-primary hover:text-primary">
      <Sun className="hidden h-4 w-4 dark:block" />
      <Moon className="h-4 w-4 dark:hidden" />
    </button>
  );
}
