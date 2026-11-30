import { cn } from "@/lib/utils";

export function TechPills({
  tags,
  className,
  max = 5,
}: {
  tags: string[];
  className?: string;
  max?: number;
}) {
  if (tags.length === 0) return null;
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {tags.slice(0, max).map((tag) => (
        <span
          key={tag}
          className="chip rounded-full px-2.5 py-0.5 font-mono text-[11px] tracking-wide text-muted-foreground"
        >
          {tag}
        </span>
      ))}
      {tags.length > max && (
        <span className="font-mono text-[11px] text-subtle">
          +{tags.length - max}
        </span>
      )}
    </div>
  );
}
