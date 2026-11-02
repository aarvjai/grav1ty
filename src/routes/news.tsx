import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site";
import { AnnouncementCard } from "@/components/blocks";
import { ANNOUNCEMENTS } from "@/lib/data";
export const Route = createFileRoute("/news")({
  head: () => ({
    meta: [
      { title: "News & Media — GRAVITY" },
      { name: "description", content: "Announcements, stories and media from GRAVITY and KREEDOTSAV 2026." },
      { property: "og:title", content: "News & Media — GRAVITY" },
      { property: "og:description", content: "Announcements, stories and media from GRAVITY and KREEDOTSAV 2026." },
    ],
  }),
  component: NewsPage,
});

function NewsPage() {
  return (
    <>
      <PageHero eyebrow="News & Media" title="The latest from the field." sub="Announcements, stories, photos and highlights." />
      <Section title="Announcements">
        <div className="grid gap-4 md:grid-cols-2">
          {ANNOUNCEMENTS.map((a) => <AnnouncementCard key={a.id} a={a} />)}
        </div>
      </Section>
    </>
  );
}
