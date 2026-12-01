import { cn, initialsOf } from "@/lib/utils";
import { mediaUrl } from "@/lib/media-url";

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
  const src = mediaUrl(mediaId, { avatar: true });

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted border border-border text-muted-foreground select-none",
        ringClass,
        className
      )}
    >
      {src ? (
        <img
          src={src}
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
