import type { OrbitalNode } from "./types";

export interface RingGeometry {
  ring: 1 | 2 | 3;
  label: string;
  radius: number;
  tiltDeg: number;
  yawDeg: number;
  speedRadPerSec: number;
  color: string;
}

export const ORBIT_RINGS: Record<1 | 2 | 3, RingGeometry> = {
  1: {
    ring: 1,
    label: "Core Engine",
    radius: 122,
    tiltDeg: 28,
    yawDeg: -10,
    speedRadPerSec: (Math.PI * 2) / 14,
    color: "#67B1A4",
  },
  2: {
    ring: 2,
    label: "UI & Frameworks",
    radius: 198,
    tiltDeg: 30,
    yawDeg: 8,
    speedRadPerSec: -(Math.PI * 2) / 18,
    color: "#4280D9",
  },
  3: {
    ring: 3,
    label: "AI, Data & Edge",
    radius: 272,
    tiltDeg: 26,
    yawDeg: -5,
    speedRadPerSec: (Math.PI * 2) / 22,
    color: "#E99E3E",
  },
};

export interface ProjectedOrbitalNode {
  node: OrbitalNode;
  x: number;
  y: number;
  z: number;
  scale: number;
  opacity: number;
  isFront: boolean;
}

export function projectPoint25D(
  radius: number,
  thetaRad: number,
  tiltDeg: number,
  yawDeg: number,
  scaleFactor = 1
): { x: number; y: number; z: number; zNorm: number } {
  const r = radius * scaleFactor;
  const tilt = (tiltDeg * Math.PI) / 180;
  const yaw = (yawDeg * Math.PI) / 180;

  const lx = r * Math.cos(thetaRad);
  const sinT = Math.sin(thetaRad);
  const yTilted = r * sinT * Math.sin(tilt);
  const zWorld = r * sinT * Math.cos(tilt);

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);

  return {
    x: lx * cosY - yTilted * sinY,
    y: lx * sinY + yTilted * cosY,
    z: zWorld,
    zNorm: sinT,
  };
}

export function computeOrbitalPositions(
  nodes: OrbitalNode[],
  elapsedSec: number,
  scaleFactor = 1
): ProjectedOrbitalNode[] {
  const items = nodes.map((node) => {
    const cfg = ORBIT_RINGS[node.ring];
    const theta = node.angleOffsetRad + cfg.speedRadPerSec * elapsedSec;
    const pt = projectPoint25D(
      cfg.radius,
      theta,
      cfg.tiltDeg,
      cfg.yawDeg,
      scaleFactor
    );
    const depth01 = (pt.zNorm + 1) * 0.5;
    return {
      node,
      x: pt.x,
      y: pt.y,
      z: pt.z,
      scale: 0.85 + depth01 * 0.15,
      opacity: 0.64 + depth01 * 0.36,
      isFront: pt.z >= 0,
    };
  });

  items.sort((a, b) => a.z - b.z);
  return items;
}

export function buildRingHalfArc(
  cx: number,
  cy: number,
  cfg: RingGeometry,
  half: "back" | "front",
  scaleFactor = 1,
  segments = 40
): string {
  const start = half === "front" ? 0 : Math.PI;
  const end = half === "front" ? Math.PI : Math.PI * 2;
  const cmds: string[] = [];

  for (let i = 0; i <= segments; i++) {
    const theta = start + ((end - start) * i) / segments;
    const pt = projectPoint25D(
      cfg.radius,
      theta,
      cfg.tiltDeg,
      cfg.yawDeg,
      scaleFactor
    );
    cmds.push(`${i === 0 ? "M" : "L"} ${(cx + pt.x).toFixed(2)} ${(cy + pt.y).toFixed(2)}`);
  }

  return cmds.join(" ");
}
