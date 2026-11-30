import { cn } from "@/lib/utils";
import { initialsOf } from "@/lib/utils";

export function Avatar({
  mediaId,
  name,
  className,
  ringClass,
}: {
  mediaId: string | null | undefined;
  name: string;
  className?: string;
  ringClass?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted border border-border text-muted-foreground select-none",
        ringClass,
        className
      )}
    >
      {mediaId ? (
         
        <img
          src={`/api/media/${mediaId}`}
          alt={`${name} avatar`}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="font-medium tracking-wide">
          {initialsOf(name)}
        </span>
      )}
    </span>
  );
}
