import Link from "next/link";
import { Archive, Plus, Users } from "@phosphor-icons/react/ssr";
import { LogoLockup } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";
import { VerifyModalTrigger } from "./verify-modal";

type ViewerProp = {
  id: string;
  fullName: string;
  matricNumber: string;
  isAdmin: boolean;
  avatarMediaId: string | null;
} | null;

export function SiteHeader({ viewer }: { viewer: ViewerProp }) {
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="glass-strong w-full border-x-0 border-t-0 rounded-none">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 pl-3 pr-1.5 sm:pl-4 sm:pr-2">
        <LogoLockup compact />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          <Link
            href="/archive"
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            <Archive className="h-4 w-4" /> Archive
          </Link>
          <Link
            href="/builders"
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            <Users className="h-4 w-4" /> Builders
          </Link>
          <Link
            href="/submit"
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            <Plus className="h-4 w-4" /> Submit
          </Link>
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          {viewer ? (
            <UserMenu viewer={viewer} />
          ) : (
            <VerifyModalTrigger
              shortLabel="Verify ID"
              className="whitespace-nowrap rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85"
            />
          )}
        </div>
        </div>
      </div>
    </header>
  );
}
