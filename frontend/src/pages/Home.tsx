import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { usePrefs } from "@/lib/store";
import type { Section } from "@/lib/types";
import { Hero, PlatformTiles, Rail } from "@/components/HomeBlocks";
import { ErrorState, Skeleton } from "@/components/ui";

/** Renders whatever sections GET /homepage returns, in order. Unknown section types are skipped silently. */
export default function Home() {
  const { currency, country } = usePrefs();
  const q = useQuery({ queryKey: ["homepage", currency, country], queryFn: () => api<Section[]>("/homepage").then((r) => r.data) });
  if (q.isLoading) {
    return (
      <main className="en-container page home" aria-busy="true" data-testid="home-loading">
        <Skeleton h={420} className="home__sk-hero" />
        <Skeleton h={24} w={220} /><div className="home__sk-row">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} h={380} />)}</div>
      </main>
    );
  }
  if (q.isError) return <main className="en-container page"><ErrorState title="The homepage didn't load" message={(q.error as Error).message} onRetry={() => q.refetch()} /></main>;
  return (
    <main className="en-container page home" data-testid="home-page">
      {q.data!.map((s) => {
        switch (s.type) {
          case "hero": return <Hero key={s.id} slides={s.data} />;
          case "best_sellers": return <Rail key={s.id} title={s.title} items={s.data.items} seeAll={s.data.see_all} testid="rail-best-sellers" />;
          case "deals": return <Rail key={s.id} title={s.title} items={s.data.items} seeAll={s.data.see_all} testid="rail-deals" />;
          case "categories": return <PlatformTiles key={s.id} title={s.title} items={s.data} />;
          default: return null;
        }
      })}
    </main>
  );
}
