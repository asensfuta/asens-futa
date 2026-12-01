import { Users } from "@phosphor-icons/react/ssr";
import { getBuildersDirectory } from "@/lib/queries";
import { BuildersDirectory } from "@/components/builders-directory";

export const dynamic = "force-dynamic";
export const metadata = { title: "Builders Directory & Leaderboard" };

export default async function BuildersPage() {
  const builders = await getBuildersDirectory();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="mb-8 flex flex-col items-start gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Builders Directory
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Verified Software Engineering builders at FUTA, ranked by weekly
            wins, community upvotes, and consecutive ship streaks.
          </p>
        </div>
        <p className="glass inline-flex items-center gap-2 rounded-full px-4 py-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          <Users className="h-3.5 w-3.5" /> {builders.length} verified{" "}
          {builders.length === 1 ? "builder" : "builders"}
        </p>
      </div>

      <BuildersDirectory builders={builders} />
    </div>
  );
}
