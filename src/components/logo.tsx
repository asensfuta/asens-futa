import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className, size = 36 }: { className?: string; size?: number }) {
  return (
     
    <img
      src="/logo.png"
      alt="ASENS FUTA logo"
      width={size}
      height={size}
      className={cn("rounded-full select-none", className)}
    />
  );
}

export function LogoLockup({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-3">
      <LogoMark size={compact ? 34 : 38} className="transition-transform group-hover:scale-105" />
      <span className="flex flex-col leading-none whitespace-nowrap">
        <span className="text-sm font-medium tracking-tight">ASENS FUTA</span>
        <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          Builder of the Week
        </span>
      </span>
    </Link>
  );
}
