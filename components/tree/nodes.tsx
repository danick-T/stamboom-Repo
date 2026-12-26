"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import { memo } from "react";
import { CARD_H, CARD_W } from "@/lib/layout";
import type { Side } from "@/lib/types";
import { AccountDot, Avatar } from "./Avatar";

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
};
export type PersonNodeType = Node<PersonData, "person">;
export type UnionNodeType = Node<Record<string, never>, "union">;

const sideStyle: Record<Side, string> = {
  mom: "border-l-mom",
  dad: "border-l-dad",
  self: "border-l-self",
};

const hidden = "!h-1 !w-1 !min-h-0 !min-w-0 !border-0 !bg-transparent";

export const PersonNode = memo(function PersonNode({ data }: NodeProps<PersonNodeType>) {
  const ring =
    data.state === "selected"
      ? "ring-4 ring-glow shadow-lg"
      : data.state === "path"
        ? "ring-2 ring-glow/70"
        : "";
  return (
    <div
      style={{ width: CARD_W, height: CARD_H }}
      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border border-l-[6px] pl-2 pr-3 transition-[opacity,box-shadow] duration-300 ${
        sideStyle[data.side]
      } ${data.placeholder ? "border-dashed border-line bg-card/70" : "border-line bg-card"} ${
        data.root ? "bg-self-soft" : ""
      } ${ring} ${data.state === "dim" ? "opacity-30" : "opacity-100"}`}
    >
      <Handle type="target" position={Position.Top} id="t" className={hidden} isConnectable={false} />
      <span className="relative shrink-0">
        <Avatar photo={data.photo} name={data.initial} side={data.side} size={42} />
        {data.account && <AccountDot label={data.account} size={13} className="-bottom-0.5 -right-0.5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={`truncate font-display text-[15px] leading-tight ${data.placeholder ? "italic text-muted" : "text-ink"}`}>
          {data.label}
        </p>
        <p className="mt-0.5 truncate text-[11px] uppercase tracking-wide text-muted">{data.sub}</p>
      </div>
      <Handle type="source" position={Position.Bottom} id="b" className={hidden} isConnectable={false} />
    </div>
  );
});

export const UnionNode = memo(function UnionNode() {
  return (
    <div className="h-1 w-1">
      <Handle type="target" position={Position.Top} id="t" className={hidden} isConnectable={false} />
      <Handle type="source" position={Position.Bottom} id="b" className={hidden} isConnectable={false} />
    </div>
  );
});

export const nodeTypes = { person: PersonNode, union: UnionNode };
