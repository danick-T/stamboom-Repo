"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { memo } from "react";
import { CARD_H, CARD_W } from "@/lib/layout";
import type { Side } from "@/lib/types";
import { AccountDot, Avatar } from "./Avatar";
import { DoveBadge, Heart } from "./marks";

export type PersonData = {
  label: string;
  sub: string;
  side: Side;
  placeholder: boolean;
  root: boolean;
  photo?: string;
  initial: string | null;
  /** Linked to an account: the accessible text for the mark ("Has an account"). */
  account?: string;
  state: "normal" | "dim" | "path" | "selected";
  /** Card colours from the generation and the kind of link (lib/kin.ts). */
  fill: string;
  border: string;
  accent: string;
  dashed: boolean;
  /** "Demi", "Ex"…; nothing for blood family. */
  chip: string | null;
  /** Passed away: the accessible text for the dove ("Deceased"). */
  deceased?: string;
};
export type UnionData = {
  /** No longer together: a broken heart. */
  ex: boolean;
  /** "Together" / "Separated", shown on hover. */
  label: string;
  dim: boolean;
};
export type BandData = {
  label: string;
  width: number;
  height: number;
  /** Very light tint of the generation and the colour of its label. */
  fill: string;
  accent: string;
  /** Room on the left for the label, before the first card. */
  labelWidth: number;
};
export type PersonNodeType = Node<PersonData, "person">;
export type UnionNodeType = Node<UnionData, "union">;
export type BandNodeType = Node<BandData, "band">;

// The thick left stripe is always the side of the family.
const sideColor: Record<Side, string> = {
  mom: "var(--mom)",
  dad: "var(--dad)",
  self: "var(--self)",
};

const hidden = "!h-1 !w-1 !min-h-0 !min-w-0 !border-0 !bg-transparent";

export const PersonNode = memo(function PersonNode({ data }: NodeProps<PersonNodeType>) {
  const ring =
    data.state === "selected"
      ? "ring-4 ring-glow shadow-lg"
      : data.state === "path"
        ? "ring-2 ring-glow/70"
        : data.root
          ? "shadow-md"
          : "shadow-sm";
  const dashed = data.dashed || data.placeholder;
  return (
    <div
      style={{
        width: CARD_W,
        height: CARD_H,
        background: data.fill,
        borderColor: data.border,
        borderStyle: dashed ? "dashed" : "solid",
        borderLeftColor: sideColor[data.side],
        borderLeftStyle: "solid",
      }}
      className={`relative flex cursor-pointer items-center gap-2.5 rounded-xl border-l-[6px] pl-2 pr-3 transition-[opacity,box-shadow] duration-300 ${
        data.root ? "border-2" : "border"
      } ${ring} ${data.state === "dim" ? "opacity-30" : "opacity-100"}`}
    >
      <Handle type="target" position={Position.Top} id="t" className={hidden} isConnectable={false} />
      <span className="relative shrink-0">
        <Avatar photo={data.photo} name={data.initial} side={data.side} size={42} deceased={!!data.deceased} />
        {data.account && <AccountDot label={data.account} size={13} className="-bottom-0.5 -right-0.5" />}
        {data.deceased && <DoveBadge label={data.deceased} size={24} className="-left-2 -top-2" />}
      </span>
      <div className="min-w-0 flex-1">
        <p
          className={`truncate font-display text-[15px] leading-tight ${data.placeholder ? "italic text-muted" : "text-ink"} ${
            data.root ? "font-semibold" : ""
          }`}
        >
          {data.label}
        </p>
        <p className="mt-0.5 truncate text-[11px] uppercase tracking-wide text-muted">{data.sub}</p>
      </div>
      {data.chip && (
        <span
          style={{ color: data.accent, borderColor: data.border }}
          className="absolute -top-2.5 right-2 rounded-full border bg-white px-1.5 py-px text-[10px] font-semibold uppercase leading-tight tracking-wide shadow-sm"
        >
          {data.chip}
        </span>
      )}
      <Handle type="source" position={Position.Bottom} id="b" className={hidden} isConnectable={false} />
    </div>
  );
});

/** Where a couple meets: a heart, broken for an ex. Children hang from here. */
export const UnionNode = memo(function UnionNode({ data }: NodeProps<UnionNodeType>) {
  return (
    <div className="relative h-1 w-1">
      <Handle type="target" position={Position.Top} id="t" className={hidden} isConnectable={false} />
      <span
        className={`absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 transition-opacity duration-300 ${data.dim ? "opacity-30" : ""}`}
      >
        <Heart broken={data.ex} size={17} label={data.label} />
      </span>
      <Handle type="source" position={Position.Bottom} id="b" className={hidden} isConnectable={false} />
    </div>
  );
});

/** A faint band behind one generation, with its name on the left. */
export const BandNode = memo(function BandNode({ data }: NodeProps<BandNodeType>) {
  return (
    <div
      style={{ width: data.width, height: data.height, background: data.fill }}
      className="flex items-center rounded-3xl"
    >
      <span
        style={{ width: data.labelWidth, color: data.accent }}
        className="px-6 text-right font-display text-lg font-semibold leading-tight"
      >
        {data.label}
      </span>
    </div>
  );
});

export const nodeTypes = { person: PersonNode, union: UnionNode, band: BandNode };
