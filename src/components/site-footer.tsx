import Link from "next/link";
import { LogoMark } from "./logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto overflow-hidden border-t border-border">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-8 py-12 md:flex-row md:items-start md:justify-between">
          <div className="flex items-center gap-3">
            <LogoMark size={44} />
            <div className="leading-tight">
              <p className="font-display text-sm font-medium tracking-tight">ASENS FUTA</p>
              <p className="mt-1 max-w-[26ch] text-xs text-muted-foreground">
                Software Engineering, FUTA. Building in public, one week at a time.
              </p>
            </div>
          </div>

          <nav
            className="grid grid-cols-2 gap-x-12 gap-y-2 text-sm text-muted-foreground"
            aria-label="Footer"
          >
            <Link href="/" className="transition-colors hover:text-foreground">Launchpad</Link>
            <Link href="/builders" className="transition-colors hover:text-foreground">Builders</Link>
            <Link href="/archive" className="transition-colors hover:text-foreground">Archive</Link>
            <Link href="/submit" className="transition-colors hover:text-foreground">Submit a build</Link>
            <Link href="/verify" className="transition-colors hover:text-foreground">Verify student ID</Link>
          </nav>

          <p className="font-mono text-[11px] tracking-wide text-subtle">
            Built by the department, for the department.
          </p>
        </div>

        <p
          aria-hidden
          className="pointer-events-none -mb-[0.14em] select-none text-center font-display text-[23vw] leading-[0.78] tracking-tight text-foreground/[0.05]"
        >
          ASENS
        </p>
      </div>
    </footer>
  );
}
