import Link from "next/link";
import { Archive, Rocket, Sparkle as Sparkle } from "@phosphor-icons/react/ssr";
import { Countdown } from "./countdown";
import { VerifyModalTrigger } from "./verify-modal";
import type { ViewerProp } from "@/lib/viewer";

export function Hero({
  cycleLabel,
  endDate,
  signedIn,
}: {
  cycleLabel: string;
  endDate: string;
  signedIn: boolean;
}) {
  return (
    <section className="hero-grid border-b border-border">
      <div className="mx-auto flex max-w-3xl flex-col items-center px-4 pb-16 pt-16 text-center sm:px-6 sm:pb-20 sm:pt-24">
        <h1 className="font-display font-display text-5xl font-normal leading-[1.02] tracking-[-0.02em] sm:text-7xl">
          Ship your build.
          <br />
          Claim the week.
        </h1>

        <p className="mt-5 max-w-xl text-balance text-sm leading-relaxed text-muted-foreground sm:text-base">
          The official launchpad of Software Engineering, FUTA. Launch what you
          shipped this week, earn the department&apos;s upvotes, and take your
          place on the podium.
        </p>

        <div className="mt-8">
          <Countdown endDate={endDate} cycleLabel={cycleLabel} />
        </div>

        <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row">
          <Link
            href="/submit"
            className="group inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-all hover:opacity-85 active:scale-[0.98]"
          >
            <Rocket className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-1" />
            Submit This Week&apos;s Project
          </Link>
          {signedIn ? (
            <Link
              href="/archive"
              className="glass glass-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium"
            >
              <Archive className="h-4 w-4" />
              Explore the Archive
            </Link>
          ) : (
            <VerifyModalTrigger className="glass glass-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium" />
          )}
        </div>

        <p className="mt-6 inline-flex items-center gap-1.5 font-mono text-[11px] text-subtle">
          <Sparkle className="h-3.5 w-3.5" />
          One upvote per student per project · voting locks every Monday 00:00 WAT
        </p>
      </div>
    </section>
  );
}
