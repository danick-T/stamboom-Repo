/* eslint-disable @next/next/no-img-element -- private photos come from our own /api/photo, not from the image optimizer */
import type { Side } from "@/lib/types";

const soft: Record<Side, string> = { mom: "bg-mom-soft text-mom", dad: "bg-dad-soft text-dad", self: "bg-self-soft text-self" };

/** A round photo, or the first letter of the name. */
export function Avatar({ photo, name, side, size }: { photo?: string; name: string | null; side: Side; size: number }) {
  const style = { width: size, height: size, fontSize: size * 0.42 };
  if (photo) return <img src={photo} alt="" width={size} height={size} style={style} className="shrink-0 rounded-full object-cover" draggable={false} />;
  return (
    <span aria-hidden style={style} className={`flex shrink-0 items-center justify-center rounded-full font-display ${soft[side]}`}>
      {name ? name.trim()[0]?.toUpperCase() : "?"}
    </span>
  );
}
