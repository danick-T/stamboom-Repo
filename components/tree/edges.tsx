"use client";

import { BaseEdge, type EdgeProps } from "@xyflow/react";
import { memo } from "react";

/** Partner → union point: straight down, then sideways. */
export const PartnerEdge = memo(function PartnerEdge({ id, sourceX, sourceY, targetX, targetY, style }: EdgeProps) {
  return <BaseEdge id={id} path={`M ${sourceX} ${sourceY} V ${targetY} H ${targetX}`} style={style} />;
});

/** Union point → child: down to a shared bar above the children, across, down. */
export const ChildEdge = memo(function ChildEdge({ id, sourceX, sourceY, targetX, targetY, style }: EdgeProps) {
  const bar = targetY - 34;
  return <BaseEdge id={id} path={`M ${sourceX} ${sourceY} V ${bar} H ${targetX} V ${targetY}`} style={style} />;
});

export const edgeTypes = { partner: PartnerEdge, child: ChildEdge };
