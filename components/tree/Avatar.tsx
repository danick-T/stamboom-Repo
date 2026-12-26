/* eslint-disable @next/next/no-img-element -- private photos come from our own /api/photo, not from the image optimizer */
import type { Side } from "@/lib/types";
import { DECEASED_FILTER } from "./marks";

const soft: Record<Side, string> = { mom: "bg-mom-soft text-mom", dad: "bg-dad-soft text-dad", self: "bg-self-soft text-self" };

/** Tiny leaf-green dot with a white ring: this person is linked to an account. */
export function AccountDot({ label, size = 12, className = "" }: { label: string; size?: number; className?: string }) {
  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      style={{ width: size, height: size }}
      className={`absolute rounded-full border-2 border-white bg-leaf shadow-sm ${className}`}
    />
  );
}

/** A round photo, or the first letter of the name. */
export function Avatar({ photo, name, side, size, deceased = false }: { photo?: string; name: string | null; side: Side; size: number; deceased?: boolean }) {
  const style = { width: size, height: size, fontSize: size * 0.42, filter: deceased ? DECEASED_FILTER : undefined };
  if (photo) return <img src={photo} alt="" width={size} height={size} style={style} className="shrink-0 rounded-full object-cover" draggable={false} />;
  return (
    <span aria-hidden style={style} className={`flex shrink-0 items-center justify-center rounded-full font-display ${soft[side]}`}>
      {name ? name.trim()[0]?.toUpperCase() : "?"}
    </span>
  );
}
