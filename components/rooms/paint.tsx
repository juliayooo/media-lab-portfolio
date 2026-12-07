"use client";
import { createContext, useContext } from "react";
import * as THREE from "three";

/** True while the work this object belongs to is hovered. */
export const HotCtx = createContext(false);

export function Paint({ color, roughness = 0.65, metalness = 0, map, bumpMap, bumpScale, alphaTest, vertexColors }: { color?: string; roughness?: number; metalness?: number; map?: THREE.Texture; bumpMap?: THREE.Texture; bumpScale?: number; alphaTest?: number; vertexColors?: boolean }) {
  const hot = useContext(HotCtx);
  return <meshStandardMaterial color={color} map={map} bumpMap={bumpMap} bumpScale={bumpScale} alphaTest={alphaTest} vertexColors={vertexColors} roughness={roughness} metalness={metalness} emissive={hot ? "#1f3fbf" : "#000000"} emissiveIntensity={hot ? 0.38 : 0} side={THREE.DoubleSide} />;
}
