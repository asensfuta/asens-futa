import Link from "next/link";
import { MagnifyingGlass as MagnifyingGlass } from "@phosphor-icons/react/ssr";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <MagnifyingGlass className="h-10 w-10 text-subtle" />
      <h1 className="font-display mt-4 text-2xl font-medium tracking-tight">
        Nothing at this address
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        The page or build you are looking for may have been moved, removed, or
        never shipped. Head back to the launchpad to see this week&apos;s race.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-opacity hover:opacity-85"
      >
        Back to the launchpad
      </Link>
    </div>
  );
}
