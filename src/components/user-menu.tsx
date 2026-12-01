"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SquaresFour as SquaresFour, SignOut as SignOut, Gear as Gear, Shield, User } from "@phosphor-icons/react/ssr";
import { Avatar } from "./avatar";

type ViewerProp = {
  id: string;
  fullName: string;
  matricNumber: string;
  isAdmin: boolean;
  avatarMediaId: string | null;
};

export function UserMenu({ viewer }: { viewer: ViewerProp }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  const profileHref = `/builder/${viewer.matricNumber.replaceAll("/", "-")}`;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Account menu"
        className="rounded-full transition-opacity hover:opacity-85 focus:outline-none focus:ring-2 focus:ring-ring"
      >
        <Avatar mediaId={viewer.avatarMediaId} name={viewer.fullName} className="h-8 w-8 text-xs" />
      </button>

      {open && (
        <div className="glass-strong rise absolute right-0 top-11 z-[60] w-56 overflow-hidden rounded-2xl shadow-xl">
          <div className="border-b border-border px-4 py-3">
            <p className="truncate text-sm font-medium">{viewer.fullName}</p>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
              {viewer.matricNumber}
            </p>
          </div>
          <div className="p-1.5 text-sm">
            <MenuLink href={profileHref} icon={<User className="h-4 w-4" />} label="My profile" onClick={() => setOpen(false)} />
            <MenuLink href="/settings" icon={<Gear className="h-4 w-4" />} label="Profile settings" onClick={() => setOpen(false)} />
            {viewer.isAdmin && (
              <MenuLink href="/admin" icon={<Shield className="h-4 w-4" />} label="Directorate admin" onClick={() => setOpen(false)} />
            )}
            <button
              type="button"
              onClick={logout}
              className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <SignOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuLink({
  href,
  icon,
  label,
  onClick,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {icon} {label}
    </Link>
  );
}
