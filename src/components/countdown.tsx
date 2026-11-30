"use client";

import { useEffect, useState } from "react";

type Remaining = { d: number; h: number; m: number; s: number } | null;

function remainingFrom(iso: string): Remaining {
  const end = new Date(iso).getTime();
  const diff = end - Date.now();
  if (diff <= 0) return null;
  const s = Math.floor(diff / 1000);
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

export function Countdown({
  endDate,
  cycleLabel,
}: {
  endDate: string;
  cycleLabel: string;
}) {
  const [left, setLeft] = useState<Remaining>(null);

  useEffect(() => {
    const tick = () => setLeft(remainingFrom(endDate));
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [endDate]);

  const cells: Array<[string, number]> = [
    ["Days", left?.d ?? 0],
    ["Hours", left?.h ?? 0],
    ["Mins", left?.m ?? 0],
    ["Secs", left?.s ?? 0],
  ];

  return (
    <div aria-label={`Time remaining in ${cycleLabel}`}>
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-subtle">
        {cycleLabel}
        {left === null ? "" : left ? "" : " · closing"}
      </p>
      <div className="mt-3 flex items-stretch justify-center gap-2 sm:gap-3">
        {cells.map(([label, value], i) => (
          <div key={label} className="flex items-center gap-2 sm:gap-3">
            <div className="glass flex min-w-[62px] flex-col items-center rounded-2xl px-3 py-2.5 sm:min-w-[74px] sm:px-4">
              <span className="font-mono text-xl font-medium tabular-nums leading-none sm:text-2xl">
                {left ? String(value).padStart(2, "0") : "--"}
              </span>
              <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-subtle">
                {label}
              </span>
            </div>
            {i < cells.length - 1 && (
              <span className="font-mono text-lg text-subtle" aria-hidden>
                :
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
