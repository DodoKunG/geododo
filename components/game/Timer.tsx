"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function Timer({
  startedAt,
  durationSeconds,
}: {
  startedAt: number | null;
  durationSeconds: number | null;
}) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!durationSeconds || !startedAt) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [durationSeconds, startedAt]);

  if (!durationSeconds || !startedAt) {
    return <span className="font-mono text-lg font-bold">∞</span>;
  }

  const remaining = Math.max(0, durationSeconds - Math.floor((now - startedAt) / 1000));
  const mm = Math.floor(remaining / 60);
  const ss = (remaining % 60).toString().padStart(2, "0");
  const urgent = remaining <= 10;

  return (
    <span className={cn("font-mono text-lg font-bold tabular-nums", urgent && "animate-pulse text-destructive")}>
      {mm}:{ss}
    </span>
  );
}
