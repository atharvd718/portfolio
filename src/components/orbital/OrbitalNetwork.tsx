"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ORBIT_RINGS,
  buildRingHalfArc,
  computeOrbitalPositions,
} from "./orbitalMath";
import type { OrbitalNetworkProps, OrbitalNode } from "./types";
import "./orbital.css";

interface NavigatorWithConnection extends Navigator {
  connection?: {
    saveData?: boolean;
  };
}

export const OrbitalNetwork: React.FC<OrbitalNetworkProps> = ({
  nodes,
  projects = [],
  coreTitle = "ATHARV",
  coreSubtitle = "FULL STACK + AI",
  className = "",
  ariaLabel = "Interactive technology orbital network",
  onSelectNode,
}) => {
  const regionRef = useRef<HTMLElement | null>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const [containerWidth, setContainerWidth] = useState(640);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabActive, setIsTabActive] = useState(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [saveData, setSaveData] = useState(false);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  // Respect OS reduced-motion and browser Save-Data preferences
  useEffect(() => {
    if (typeof window === "undefined") return;
    const nav = navigator as NavigatorWithConnection;
    if (nav.connection?.saveData) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSaveData(true);
    }
    if (!window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // ResizeObserver for fluid scaling down to 360px mobile
  useEffect(() => {
    const el = regionRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        void dpr;
        setContainerWidth(Math.round(entry.contentRect.width));
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // IntersectionObserver pauses rAF when scrolled off-screen
  useEffect(() => {
    const el = regionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Pause when tab is hidden
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVis = () => setIsTabActive(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const isCompactMobile = containerWidth < 500;
  const shouldAnimate =
    isVisible && isTabActive && !prefersReducedMotion && !saveData && !isCompactMobile;

  useEffect(() => {
    if (!shouldAnimate) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      setElapsedSec((prev) => prev + dt);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [shouldAnimate]);

  const activeId = hoveredId ?? selectedId;
  const activeNode = useMemo(
    () => nodes.find((n) => n.id === activeId) ?? null,
    [nodes, activeId]
  );

  const relatedProjects = useMemo(() => {
    if (!activeId) return [];
    return projects.filter((p) => p.connectedNodeIds.includes(activeId));
  }, [projects, activeId]);

  const connectedPeerIds = useMemo(() => {
    if (!activeId) return new Set<string>();
    const set = new Set<string>([activeId]);
    for (const proj of relatedProjects) {
      for (const nid of proj.connectedNodeIds) {
        set.add(nid);
      }
    }
    return set;
  }, [activeId, relatedProjects]);

  const stageW = Math.max(300, containerWidth - 36);
  const stageH = isCompactMobile ? 120 : Math.min(480, Math.max(380, Math.round(stageW * 0.72)));
  const scaleFactor = Math.min(1, stageW / 710);
  const cx = stageW * 0.5;
  const cy = stageH * 0.5;

  const projected = useMemo(
    () => computeOrbitalPositions(nodes, elapsedSec, scaleFactor),
    [nodes, elapsedSec, scaleFactor]
  );

  const handleSelect = useCallback(
    (node: OrbitalNode) => {
      setSelectedId((prev) => {
        const next = prev === node.id ? null : node.id;
        onSelectNode?.(next ? node : null);
        return next;
      });
    },
    [onSelectNode]
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion || saveData || isCompactMobile || !regionRef.current) return;
    const rect = regionRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({
      rx: Math.max(-6, Math.min(6, -ny * 6)),
      ry: Math.max(-6, Math.min(6, nx * 6)),
    });
  };

  const handlePointerLeave = () => {
    setHoveredId(null);
    setTilt({ rx: 0, ry: 0 });
  };

  const handleNodeKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number,
    node: OrbitalNode
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleSelect(node);
      return;
    }
    let nextIdx = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (idx + 1) % nodes.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (idx - 1 + nodes.length) % nodes.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = nodes.length - 1;
    }
    if (nextIdx >= 0) {
      e.preventDefault();
      btnRefs.current[nextIdx]?.focus();
    }
  };

  const rings: Array<1 | 2 | 3> = [3, 2, 1];

  return (
    <section
      ref={regionRef}
      role="region"
      aria-label={ariaLabel}
      className={`orbital-root ${className}`.trim()}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {isCompactMobile ? (
        <div>
          <div style={{ textAlign: "center", padding: "4px 0 8px" }}>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{coreTitle}</div>
            <div
              style={{
                fontSize: 12,
                color: "var(--orb-muted)",
                letterSpacing: "0.06em",
              }}
            >
              {coreSubtitle}
            </div>
          </div>
          <div className="orbital-mobile-grid" role="group" aria-label="Technologies">
            {nodes.map((node, idx) => {
              const isActive = connectedPeerIds.has(node.id);
              const cfg = ORBIT_RINGS[node.ring];
              return (
                <button
                  key={node.id}
                  ref={(el) => {
                    btnRefs.current[idx] = el;
                  }}
                  type="button"
                  tabIndex={idx === 0 || selectedId === node.id ? 0 : -1}
                  data-active={isActive ? "true" : "false"}
                  aria-pressed={selectedId === node.id}
                  className="orbital-mobile-btn"
                  onClick={() => handleSelect(node)}
                  onKeyDown={(e) => handleNodeKeyDown(e, idx, node)}
                >
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 999,
                      backgroundColor: cfg.color,
                      flexShrink: 0,
                    }}
                  />
                  <span>{node.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="orbital-stage" style={{ height: stageH }}>
          <div
            className="orbital-tilt-plane"
            style={{
              transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(
                2
              )}deg)`,
            }}
          >
            {/* Back Arcs */}
            <svg
              width={stageW}
              height={stageH}
              style={{ position: "absolute", inset: 0, overflow: "visible" }}
              aria-hidden="true"
            >
              {rings.map((ringNum) => {
                const cfg = ORBIT_RINGS[ringNum];
                return (
                  <path
                    key={`b-${ringNum}`}
                    d={buildRingHalfArc(cx, cy, cfg, "back", scaleFactor)}
                    fill="none"
                    stroke={cfg.color}
                    strokeOpacity={0.34}
                    strokeWidth={1.4}
                    strokeDasharray="5 6"
                  />
                );
              })}
            </svg>

            {/* Central Core */}
            <div
              style={{
                position: "absolute",
                left: cx,
                top: cy,
                width: Math.round(100 * scaleFactor),
                height: Math.round(100 * scaleFactor),
                transform: "translate(-50%, -50%)",
                borderRadius: 999,
                backgroundColor: "var(--orb-surface)",
                border: "2px solid var(--orb-accent)",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                zIndex: 10,
                pointerEvents: "none",
              }}
            >
              <span style={{ fontWeight: 800, fontSize: 14, letterSpacing: "0.06em" }}>
                {coreTitle}
              </span>
              <span style={{ fontSize: 9, color: "var(--orb-muted)", marginTop: 2 }}>
                {coreSubtitle}
              </span>
            </div>

            {/* Front Arcs */}
            <svg
              width={stageW}
              height={stageH}
              style={{
                position: "absolute",
                inset: 0,
                overflow: "visible",
                zIndex: 12,
                pointerEvents: "none",
              }}
              aria-hidden="true"
            >
              {rings.map((ringNum) => {
                const cfg = ORBIT_RINGS[ringNum];
                return (
                  <path
                    key={`f-${ringNum}`}
                    d={buildRingHalfArc(cx, cy, cfg, "front", scaleFactor)}
                    fill="none"
                    stroke={cfg.color}
                    strokeOpacity={0.74}
                    strokeWidth={1.8}
                  />
                );
              })}
            </svg>

            {/* Depth-sorted Interactive Node Pills */}
            {projected.map((p) => {
              const idx = nodes.findIndex((n) => n.id === p.node.id);
              const cfg = ORBIT_RINGS[p.node.ring];
              const isSelected = selectedId === p.node.id;
              const isPeer = connectedPeerIds.has(p.node.id);
              const isDimmed = Boolean(activeId && !isPeer);

              return (
                <button
                  key={p.node.id}
                  ref={(el) => {
                    btnRefs.current[idx] = el;
                  }}
                  type="button"
                  tabIndex={idx === 0 || isSelected ? 0 : -1}
                  data-active={isPeer ? "true" : "false"}
                  data-dimmed={isDimmed ? "true" : "false"}
                  aria-pressed={isSelected}
                  className="orbital-node-btn"
                  style={{
                    left: cx + p.x,
                    top: cy + p.y,
                    transform: `translate(-50%, -50%) scale(${p.scale.toFixed(3)})`,
                    opacity: p.opacity,
                    zIndex: p.isFront ? 20 : 5,
                  }}
                  onMouseEnter={() => setHoveredId(p.node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => handleSelect(p.node)}
                  onKeyDown={(e) => handleNodeKeyDown(e, idx, p.node)}
                >
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 999,
                      backgroundColor: cfg.color,
                      flexShrink: 0,
                    }}
                  />
                  <span>{p.node.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Accessible Live Region Readout */}
      <div className="orbital-readout" aria-live="polite">
        {activeNode ? (
          <>
            <span>
              <strong>{activeNode.label}</strong> ({ORBIT_RINGS[activeNode.ring].label})
            </span>
            <span style={{ color: "var(--orb-muted)" }}>
              {relatedProjects.length > 0
                ? `Used in: ${relatedProjects.map((p) => p.title).join(", ")}`
                : "Core portfolio technology"}
            </span>
          </>
        ) : (
          <span style={{ color: "var(--orb-muted)" }}>
            Hover, tap, or use arrow keys + Enter on any node to inspect connected projects.
          </span>
        )}
      </div>
    </section>
  );
};
