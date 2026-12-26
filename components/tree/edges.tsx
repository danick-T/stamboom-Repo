"use client";

import { BaseEdge, type EdgeProps } from "@xyflow/react";
import { memo } from "react";

/** Partner → union point: straight down, then sideways. Dashed for an ex (via style). */
export const PartnerEdge = memo(function PartnerEdge({ id, sourceX, sourceY, targetX, targetY, style }: EdgeProps) {
  return <BaseEdge id={id} path={`M ${sourceX} ${sourceY} V ${targetY} H ${targetX}`} style={style} />;
});

/**
 * Union point → child: down to a bar shared by that couple's children,
 * across, down. The bar sits just under the union point, so two couples
 * whose children share a row (one person with two partners) get their own
 * bar instead of lines on top of each other.
 */
export const ChildEdge = memo(function ChildEdge({ id, sourceX, sourceY, targetX, targetY, style }: EdgeProps) {
  const bar = Math.max(sourceY + 6, Math.min(sourceY + 28, targetY - 24));
  return <BaseEdge id={id} path={`M ${sourceX} ${sourceY} V ${bar} H ${targetX} V ${targetY}`} style={style} />;
});

export const edgeTypes = { partner: PartnerEdge, child: ChildEdge };
