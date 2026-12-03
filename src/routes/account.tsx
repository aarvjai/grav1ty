import { createFileRoute, Link } from "@tanstack/react-router";
import { Star, ShieldCheck, LogOut } from "lucide-react";
import { PageHero, Section, EmptyState } from "@/components/site";
import { MatchList } from "@/components/match";
import { SignIn } from "@/components/auth";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/supabase";
import { useFollows, useMatches, useProfile, useSession } from "@/lib/api";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "My GRAVITY" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { user, ready } = useSession();
  if (!supabase)
    return (
      <div className="mx-auto max-w-xl px-5 pt-20">
        <EmptyState
          icon={<Star className="h-5 w-5" />}
          title="Accounts are coming soon"
          body="Fan accounts switch on once the GRAVITY backend is connected."
        />
      </div>
    );
  if (!ready) return null;
  return user ? <Dashboard userId={user.id} email={user.email ?? ""} /> : <SignIn />;
}

function Dashboard({ userId, email }: { userId: string; email: string }) {
  const { data: profile } = useProfile(userId);
  const { data: follows } = useFollows(userId);
  const teamIds = follows?.filter((f) => f.target_type === "team").map((f) => f.target_id) ?? [];
  const feed = useMatches({ status: ["live", "scheduled"], teamIds, limit: 20 });
  const staff = profile?.role === "admin" || profile?.role === "scorekeeper";
  return (
    <>
      <PageHero
        eyebrow="My GRAVITY"
        title={`Hey, ${profile?.display_name ?? email.split("@")[0]}.`}
        sub="Your teams, your matches, all in one place."
      />
      <div className="mx-auto flex max-w-7xl flex-wrap gap-3 px-5 pt-8">
        {staff && (
          <Button asChild variant="outline">
            <Link to="/admin">
              <ShieldCheck /> Scorekeeper console
            </Link>
          </Button>
        )}
        <Button variant="ghost" onClick={() => supabase!.auth.signOut()}>
          <LogOut /> Sign out
        </Button>
      </div>
      <Section title="My feed">
        {teamIds.length ? (
          <MatchList
            matches={feed.data}
            loading={feed.isLoading}
            empty={{
              icon: <Star className="h-5 w-5" />,
              title: "No upcoming matches",
              body: "Your followed teams have nothing scheduled right now.",
            }}
          />
        ) : (
          <EmptyState
            icon={<Star className="h-5 w-5" />}
            title="Follow a team to build your feed"
            body="Tap the star on any team or athlete and their matches show up here."
          />
        )}
        <div className="mt-6">
          <Link to="/teams" className="text-sm font-semibold text-primary hover:underline">
            Browse teams →
          </Link>
        </div>
      </Section>
    </>
  );
}
