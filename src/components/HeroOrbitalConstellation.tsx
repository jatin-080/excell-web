"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { EXEC_EASE, EXEC_SPRING } from "@/components/MotionPrimitives";
import {
  ORBITAL_CLUSTERS,
  type OrbitalCluster,
  type OrbitalSubNode,
} from "@/data/orbitalTopics";

interface ProjectedClusterState {
  cluster: OrbitalCluster;
  x: number;
  y: number;
  depthScale: number;
  depthAlpha: number;
  satellites: Array<{ x: number; y: number }>;
}

interface StageBounds {
  width: number;
  height: number;
}

interface ExpandedNodeLayout {
  node: OrbitalSubNode;
  x: number;
  y: number;
  isHubLeft: boolean;
  isTopHalf: boolean;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getClusterCenter(
  width: number,
  height: number,
  ringIndex: 0 | 1,
  angle: number,
  tiltX: number,
  tiltY: number
): { x: number; y: number; depthScale: number; depthAlpha: number } {
  const cx = width * 0.5 + tiltX * 10;
  const cy = height * 0.49 + tiltY * 8;
  const rx =
    ringIndex === 0 ? Math.min(width * 0.31, 175) : Math.min(width * 0.42, 248);
  const ry =
    ringIndex === 0
      ? Math.min(height * 0.25, 102)
      : Math.min(height * 0.35, 146);

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  // Subtle 2.5D elliptical tilt around X and Y
  const x = cx + cosA * rx + sinA * tiltX * 14;
  const y = cy + sinA * ry + cosA * tiltY * 9;

  // Depth factor in [-1, 1] (front = +1, back = -1)
  const depth = sinA;
  const depthScale = 0.84 + (depth + 1) * 0.14;
  const depthAlpha = 0.62 + (depth + 1) * 0.19;

  return { x, y, depthScale, depthAlpha };
}

function computeExpandedWebLayout(
  cluster: OrbitalCluster,
  bounds: StageBounds
): {
  hubX: number;
  hubY: number;
  items: ExpandedNodeLayout[];
} {
  const { width, height } = bounds;
  const isCompact = width < 480;
  const hubX = width * 0.5;
  const hubY = isCompact ? height * 0.45 : height * 0.48;

  const count = cluster.nodes.length;
  const rx = isCompact
    ? Math.max(96, Math.min(118, width * 0.32))
    : Math.min(218, width * 0.35);
  const ry = isCompact
    ? Math.max(88, Math.min(114, height * 0.28))
    : Math.min(148, height * 0.33);

  const items: ExpandedNodeLayout[] = cluster.nodes.map((node, idx) => {
    const theta = -Math.PI / 2 + (idx / count) * Math.PI * 2;
    const rawX = hubX + Math.cos(theta) * rx;
    const rawY = hubY + Math.sin(theta) * ry;
    const padX = isCompact ? 62 : 84;
    const padTop = 38;
    const padBottom = isCompact ? 76 : 62;

    const x = clamp(rawX, padX, Math.max(padX, width - padX));
    const y = clamp(rawY, padTop, Math.max(padTop, height - padBottom));
    return {
      node,
      x,
      y,
      isHubLeft: x < hubX,
      isTopHalf: y < hubY,
    };
  });

  return { hubX, hubY, items };
}

function drawCircuitEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  isExpanded: boolean,
  alphaScale: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = isExpanded ? 0.22 : 0.88 * alphaScale;

  // Outer architectural reticle ring
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(59, 95, 148, 0.28)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Inner dashed dial ring
  ctx.beginPath();
  ctx.setLineDash([3, 4]);
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(42, 122, 120, 0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.setLineDash([]);

  // Precision orthogonal circuit traces
  ctx.strokeStyle = "rgba(59, 95, 148, 0.52)";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-3.5, -6);
  ctx.lineTo(3.5, 6);
  ctx.lineTo(7, 0);
  ctx.lineTo(14, 0);
  ctx.stroke();

  // Center core diamond node
  ctx.beginPath();
  ctx.moveTo(0, -11);
  ctx.lineTo(11, 0);
  ctx.lineTo(0, 11);
  ctx.lineTo(-11, 0);
  ctx.closePath();
  ctx.strokeStyle = "rgba(59, 95, 148, 0.28)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Terminal pin dots
  const pins: Array<[number, number]> = [
    [-14, 0],
    [14, 0],
    [0, -14],
    [0, 14],
  ];
  for (const [px, py] of pins) {
    ctx.beginPath();
    ctx.arc(px, py, 2, 0, Math.PI * 2);
    ctx.fillStyle = "#3b5f94";
    ctx.fill();
  }

  ctx.restore();
}

export default function HeroOrbitalConstellation() {
  const shouldReduce = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [stageBounds, setStageBounds] = useState<StageBounds>({
    width: 640,
    height: 440,
  });
  const [hoveredClusterId, setHoveredClusterId] = useState<string | null>(null);
  const [hoverPreviewPos, setHoverPreviewPos] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [expandedClusterId, setExpandedClusterId] = useState<string | null>(
    null
  );
  const [activeSubNodeId, setActiveSubNodeId] = useState<string | null>(null);

  // Mutable animation refs — zero React re-renders per frame!
  const anglesRef = useRef<number[]>(
    ORBITAL_CLUSTERS.map((c) => c.initialAngleRad)
  );
  const pointerRef = useRef<{
    x: number;
    y: number;
    active: boolean;
    normX: number;
    normY: number;
    tiltX: number;
    tiltY: number;
  }>({
    x: 320,
    y: 220,
    active: false,
    normX: 0,
    normY: 0,
    tiltX: 0,
    tiltY: 0,
  });
  const speedScaleRef = useRef<number>(1);
  const expandBlendRef = useRef<number>(0);
  const hoveredClusterIdRef = useRef<string | null>(null);
  const expandedClusterIdRef = useRef<string | null>(null);
  const activeSubNodeIdRef = useRef<string | null>(null);
  const shouldReduceRef = useRef<boolean>(shouldReduce);
  const projectedClustersRef = useRef<ProjectedClusterState[]>([]);
  const stageBoundsRef = useRef<StageBounds>({ width: 640, height: 440 });

  useEffect(() => {
    hoveredClusterIdRef.current = hoveredClusterId;
  }, [hoveredClusterId]);

  useEffect(() => {
    expandedClusterIdRef.current = expandedClusterId;
  }, [expandedClusterId]);

  useEffect(() => {
    activeSubNodeIdRef.current = activeSubNodeId;
  }, [activeSubNodeId]);

  useEffect(() => {
    shouldReduceRef.current = shouldReduce;
  }, [shouldReduce]);

  const expandedCluster = useMemo(
    () =>
      ORBITAL_CLUSTERS.find((c) => c.id === expandedClusterId) ?? null,
    [expandedClusterId]
  );

  const hoveredCluster = useMemo(
    () => ORBITAL_CLUSTERS.find((c) => c.id === hoveredClusterId) ?? null,
    [hoveredClusterId]
  );

  const expandedLayout = useMemo(() => {
    if (!expandedCluster) return null;
    return computeExpandedWebLayout(expandedCluster, stageBounds);
  }, [expandedCluster, stageBounds]);

  const activeSubNode = useMemo(() => {
    if (!expandedCluster) return null;
    if (!activeSubNodeId) return null;
    return (
      expandedCluster.nodes.find((n) => n.id === activeSubNodeId) ?? null
    );
  }, [expandedCluster, activeSubNodeId]);

  const activeSubNodeCoords = useMemo(() => {
    if (!expandedLayout || !activeSubNodeId) return null;
    return (
      expandedLayout.items.find((item) => item.node.id === activeSubNodeId) ??
      null
    );
  }, [expandedLayout, activeSubNodeId]);

  const collapseConstellation = useCallback(() => {
    setExpandedClusterId(null);
    setActiveSubNodeId(null);
  }, []);

  const expandCluster = useCallback((clusterId: string) => {
    setHoveredClusterId(null);
    setHoverPreviewPos(null);
    setExpandedClusterId(clusterId);
    const target = ORBITAL_CLUSTERS.find((c) => c.id === clusterId);
    setActiveSubNodeId(target?.nodes[0]?.id ?? null);
  }, []);

  // Close on Escape key or pointer click outside the constellation stage
  useEffect(() => {
    if (!expandedClusterId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        collapseConstellation();
      }
    };

    const handleOutsidePointer = (event: PointerEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        collapseConstellation();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handleOutsidePointer);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handleOutsidePointer);
    };
  }, [expandedClusterId, collapseConstellation]);

  // Measure canvas stage cleanly via ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const syncCanvasSize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(280, Math.round(rect.width));
      const height = Math.max(300, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      stageBoundsRef.current = { width, height };
      setStageBounds((prev) =>
        prev.width === width && prev.height === height
          ? prev
          : { width, height }
      );
    };

    syncCanvasSize();
    const observer = new ResizeObserver(syncCanvasSize);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // 120fps requestAnimationFrame delta-time loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const { width, height } = stageBoundsRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const reduced = shouldReduceRef.current;
      const expandedId = expandedClusterIdRef.current;
      const hoveredId = hoveredClusterIdRef.current;
      const activeNodeId = activeSubNodeIdRef.current;

      // Smoothly damp orbital speed on hover, pause completely when expanded or reduced-motion
      const targetSpeed = reduced || expandedId ? 0 : hoveredId ? 0.08 : 1;
      const dampRate = 1 - Math.exp(-8 * dt);
      speedScaleRef.current +=
        (targetSpeed - speedScaleRef.current) * (reduced ? 1 : dampRate);

      const targetExpand = expandedId ? 1 : 0;
      expandBlendRef.current +=
        (targetExpand - expandBlendRef.current) * (reduced ? 1 : 1 - Math.exp(-10 * dt));

      // Smooth cursor 2.5D parallax tilt
      const ptr = pointerRef.current;
      const targetTiltX = reduced || !ptr.active ? 0 : ptr.normX;
      const targetTiltY = reduced || !ptr.active ? 0 : ptr.normY;
      ptr.tiltX += (targetTiltX - ptr.tiltX) * (reduced ? 1 : dampRate);
      ptr.tiltY += (targetTiltY - ptr.tiltY) * (reduced ? 1 : dampRate);

      // Advance cluster angles
      if (!reduced && speedScaleRef.current > 0.001) {
        for (let i = 0; i < ORBITAL_CLUSTERS.length; i += 1) {
          anglesRef.current[i] +=
            ORBITAL_CLUSTERS[i].orbitSpeed * speedScaleRef.current * dt;
        }
      }

      // Compute projected positions
      const projected: ProjectedClusterState[] = ORBITAL_CLUSTERS.map(
        (cluster, idx) => {
          const angle = anglesRef.current[idx];
          const center = getClusterCenter(
            width,
            height,
            cluster.ringIndex,
            angle,
            ptr.tiltX,
            ptr.tiltY
          );

          const satCount = cluster.nodes.length;
          const satOrbitR = (width < 480 ? 22 : 29) * center.depthScale;
          const satellites = cluster.nodes.map((_, sIdx) => {
            const sAngle =
              angle * 1.45 + (sIdx / satCount) * Math.PI * 2;
            return {
              x: center.x + Math.cos(sAngle) * satOrbitR,
              y: center.y + Math.sin(sAngle) * satOrbitR * 0.78,
            };
          });

          return {
            cluster,
            x: center.x,
            y: center.y,
            depthScale: center.depthScale,
            depthAlpha: center.depthAlpha,
            satellites,
          };
        }
      );

      projectedClustersRef.current = projected;

      // Render frame at native devicePixelRatio
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural backdrop radial gradient
      const bgGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        16,
        width * 0.5,
        height * 0.48,
        Math.max(width, height) * 0.65
      );
      bgGrad.addColorStop(0, "#ffffff");
      bgGrad.addColorStop(0.58, "#f8f7f5");
      bgGrad.addColorStop(1, "#f2f0ec");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Cursor-following ambient radial spotlight glow
      if (ptr.active && !reduced) {
        const spotGrad = ctx.createRadialGradient(
          ptr.x,
          ptr.y,
          4,
          ptr.x,
          ptr.y,
          170
        );
        spotGrad.addColorStop(0, "rgba(59, 95, 148, 0.11)");
        spotGrad.addColorStop(0.55, "rgba(42, 122, 120, 0.045)");
        spotGrad.addColorStop(1, "rgba(59, 95, 148, 0)");
        ctx.fillStyle = spotGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Subtle architectural coordinate dot lattice
      ctx.fillStyle = "rgba(82, 82, 91, 0.085)";
      const gridStep = 28;
      for (let gx = gridStep; gx < width; gx += gridStep) {
        for (let gy = gridStep; gy < height - 22; gy += gridStep) {
          ctx.fillRect(gx, gy, 1, 1);
        }
      }

      const cx = width * 0.5 + ptr.tiltX * 10;
      const cy = height * 0.49 + ptr.tiltY * 8;
      const orbitFade = 1 - expandBlendRef.current * 0.82;

      // Draw crisp hairline 2.5D elliptical orbital rings
      const rings: Array<{ rx: number; ry: number; dashed: boolean }> = [
        {
          rx: Math.min(width * 0.31, 175),
          ry: Math.min(height * 0.25, 102),
          dashed: false,
        },
        {
          rx: Math.min(width * 0.42, 248),
          ry: Math.min(height * 0.35, 146),
          dashed: true,
        },
      ];

      for (const ring of rings) {
        ctx.save();
        ctx.globalAlpha = orbitFade;
        ctx.beginPath();
        ctx.ellipse(cx, cy, ring.rx, ring.ry, 0, 0, Math.PI * 2);
        if (ring.dashed) {
          ctx.setLineDash([4, 6]);
          ctx.strokeStyle = "rgba(82, 82, 91, 0.16)";
        } else {
          ctx.strokeStyle = "rgba(59, 95, 148, 0.20)";
        }
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      }

      // Draw central geometric circuit emblem
      drawCircuitEmblem(ctx, cx, cy, Boolean(expandedId), orbitFade);

      // Sort clusters back-to-front by Y depth for crisp 2.5D overlap
      const sorted = [...projected].sort((a, b) => a.y - b.y);

      for (const item of sorted) {
        const isHovered = item.cluster.id === hoveredId;
        const isThisExpanded = item.cluster.id === expandedId;
        if (expandedId && !isThisExpanded && expandBlendRef.current > 0.7) {
          continue;
        }

        const baseAlpha = expandedId
          ? isThisExpanded
            ? 1 - expandBlendRef.current
            : (1 - expandBlendRef.current) * 0.4
          : item.depthAlpha;

        if (baseAlpha <= 0.02) continue;

        ctx.save();
        ctx.globalAlpha = baseAlpha;

        // Faint radial tether from central emblem to hovered cluster
        if (isHovered && !expandedId) {
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(item.x, item.y);
          ctx.strokeStyle = item.cluster.accentHex;
          ctx.globalAlpha = 0.26;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.globalAlpha = baseAlpha;
        }

        // Luminous halo around cluster orb
        const haloR = (isHovered ? 38 : 26) * item.depthScale;
        const halo = ctx.createRadialGradient(
          item.x,
          item.y,
          2,
          item.x,
          item.y,
          haloR
        );
        halo.addColorStop(0, item.cluster.glowHex);
        halo.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(item.x, item.y, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Satellite filaments & micro-nodes
        for (let sIdx = 0; sIdx < item.satellites.length; sIdx += 1) {
          const sat = item.satellites[sIdx];
          ctx.beginPath();
          ctx.moveTo(item.x, item.y);
          ctx.lineTo(sat.x, sat.y);
          ctx.strokeStyle = isHovered
            ? item.cluster.accentHex
            : "rgba(82, 82, 91, 0.22)";
          ctx.globalAlpha = isHovered ? baseAlpha * 0.55 : baseAlpha * 0.35;
          ctx.lineWidth = isHovered ? 1.1 : 0.75;
          ctx.stroke();

          ctx.globalAlpha = isHovered ? baseAlpha : baseAlpha * 0.72;
          ctx.beginPath();
          ctx.arc(
            sat.x,
            sat.y,
            (isHovered ? 3.2 : 2.1) * item.depthScale,
            0,
            Math.PI * 2
          );
          ctx.fillStyle = isHovered ? item.cluster.accentHex : "#64748b";
          ctx.fill();
        }

        // Cluster core orb (soft architectural ring + crisp center)
        ctx.globalAlpha = baseAlpha;
        const coreR = (isHovered ? 13 : 10) * item.depthScale;
        ctx.beginPath();
        ctx.arc(item.x, item.y, coreR, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.lineWidth = isHovered ? 2.2 : 1.5;
        ctx.strokeStyle = item.cluster.accentHex;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(item.x, item.y, coreR * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = item.cluster.accentHex;
        ctx.fill();

        // Legible cluster short label pill under orb
        const labelText = item.cluster.shortLabel;
        ctx.font = `${isHovered ? 600 : 500} ${
          width < 480 ? 10 : 11
        }px Inter, system-ui, sans-serif`;
        const metrics = ctx.measureText(labelText);
        const pillW = metrics.width + 14;
        const pillH = 19;
        const pillX = clamp(item.x - pillW / 2, 6, width - pillW - 6);
        const pillY = clamp(
          item.y + coreR + 7,
          6,
          height - pillH - 36
        );

        ctx.fillStyle = isHovered
          ? item.cluster.accentHex
          : "rgba(255, 255, 255, 0.92)";
        ctx.strokeStyle = isHovered
          ? item.cluster.accentHex
          : "rgba(228, 228, 231, 0.95)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, 999);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isHovered ? "#ffffff" : "#1e1e1e";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(labelText, pillX + pillW / 2, pillY + pillH / 2 + 0.5);

        ctx.restore();
      }

      // Draw expanded interactive connected web edges when a cluster is expanded
      if (expandedId) {
        const expCluster = ORBITAL_CLUSTERS.find((c) => c.id === expandedId);
        if (expCluster) {
          const layout = computeExpandedWebLayout(expCluster, { width, height });
          const blend = expandBlendRef.current;

          ctx.save();
          ctx.globalAlpha = blend;

          // Subtle ambient glow behind expanded hub
          const hubGlow = ctx.createRadialGradient(
            layout.hubX,
            layout.hubY,
            4,
            layout.hubX,
            layout.hubY,
            135
          );
          hubGlow.addColorStop(0, expCluster.glowHex);
          hubGlow.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = hubGlow;
          ctx.beginPath();
          ctx.arc(layout.hubX, layout.hubY, 135, 0, Math.PI * 2);
          ctx.fill();

          // Perimeter constellation web links between adjacent nodes
          for (let i = 0; i < layout.items.length; i += 1) {
            const curr = layout.items[i];
            const next = layout.items[(i + 1) % layout.items.length];
            const touchesActive =
              curr.node.id === activeNodeId || next.node.id === activeNodeId;

            ctx.beginPath();
            ctx.moveTo(curr.x, curr.y);
            ctx.lineTo(next.x, next.y);
            ctx.strokeStyle = touchesActive
              ? expCluster.accentHex
              : "rgba(100, 116, 139, 0.20)";
            ctx.lineWidth = touchesActive ? 1.4 : 0.85;
            ctx.stroke();
          }

          // Radial spoke links from hub to every satellite property node
          for (const item of layout.items) {
            const isNodeActive = item.node.id === activeNodeId;
            ctx.beginPath();
            ctx.moveTo(layout.hubX, layout.hubY);
            ctx.lineTo(item.x, item.y);
            ctx.strokeStyle = isNodeActive
              ? expCluster.accentHex
              : "rgba(59, 95, 148, 0.28)";
            ctx.lineWidth = isNodeActive ? 2 : 1;
            ctx.stroke();
          }

          ctx.restore();
        }
      }

      ctx.restore();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  function findClusterAtPoint(
    localX: number,
    localY: number
  ): ProjectedClusterState | null {
    const hitRadius = stageBoundsRef.current.width < 480 ? 36 : 42;
    let best: ProjectedClusterState | null = null;
    let bestDist = hitRadius;

    for (const item of projectedClustersRef.current) {
      const dist = Math.hypot(item.x - localX, item.y - localY);
      if (dist <= bestDist) {
        bestDist = dist;
        best = item;
      }
    }
    return best;
  }

  function handleCanvasPointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    const { width, height } = stageBoundsRef.current;

    pointerRef.current.x = localX;
    pointerRef.current.y = localY;
    pointerRef.current.active = true;
    pointerRef.current.normX = clamp((localX / Math.max(1, width) - 0.5) * 2, -1, 1);
    pointerRef.current.normY = clamp((localY / Math.max(1, height) - 0.5) * 2, -1, 1);

    if (expandedClusterIdRef.current) {
      if (hoveredClusterIdRef.current !== null) {
        setHoveredClusterId(null);
        setHoverPreviewPos(null);
      }
      return;
    }

    const hit = findClusterAtPoint(localX, localY);
    if (hit) {
      if (hoveredClusterIdRef.current !== hit.cluster.id) {
        setHoveredClusterId(hit.cluster.id);
      }
      setHoverPreviewPos({ x: hit.x, y: hit.y });
    } else if (hoveredClusterIdRef.current !== null) {
      setHoveredClusterId(null);
      setHoverPreviewPos(null);
    }
  }

  function handleCanvasPointerLeave() {
    pointerRef.current.active = false;
    if (hoveredClusterIdRef.current !== null) {
      setHoveredClusterId(null);
      setHoverPreviewPos(null);
    }
  }

  function handleCanvasClick(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;

    if (expandedClusterIdRef.current) {
      collapseConstellation();
      return;
    }

    const hit = findClusterAtPoint(localX, localY);
    if (hit) {
      expandCluster(hit.cluster.id);
    }
  }

  const clampedPreviewStyle = useMemo(() => {
    if (!hoverPreviewPos || !hoveredCluster || expandedCluster) return null;
    const cardW = 240;
    const left = clamp(
      hoverPreviewPos.x - cardW / 2,
      10,
      Math.max(10, stageBounds.width - cardW - 10)
    );
    const placeAbove = hoverPreviewPos.y > stageBounds.height * 0.45;
    const top = placeAbove
      ? Math.max(10, hoverPreviewPos.y - 116)
      : Math.min(Math.max(10, stageBounds.height - 135), hoverPreviewPos.y + 34);
    return { left, top, width: cardW };
  }, [hoverPreviewPos, hoveredCluster, expandedCluster, stageBounds]);

  return (
    <div
      ref={containerRef}
      data-orbital-constellation="true"
      data-hovered-cluster={hoveredClusterId ?? ""}
      data-expanded-cluster={expandedClusterId ?? ""}
      className="relative h-[375px] w-full overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-base)] shadow-[var(--shadow-card)] select-none sm:h-[430px] lg:h-[460px]"
    >
      {/* Top subtle status bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-3.5 py-2.5 sm:px-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-white/88 px-2.5 py-0.5 text-[0.68rem] font-semibold tracking-wide text-[var(--color-text-secondary)] backdrop-blur-sm">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]"
          />
          {expandedCluster
            ? `${expandedCluster.title} · ${expandedCluster.nodes.length} Concept Nodes`
            : "Interactive ECE/EE Topic Constellation"}
        </span>

        {expandedCluster ? (
          <button
            type="button"
            id="orbital-collapse-btn"
            onClick={collapseConstellation}
            className="pointer-events-auto cursor-pointer rounded-full border border-[var(--color-border)] bg-white/95 px-2.5 py-0.5 text-[0.7rem] font-semibold text-[var(--color-text-primary)] shadow-xs transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)]"
          >
            Collapse (Esc)
          </button>
        ) : (
          <span className="hidden rounded-full border border-[var(--color-border)] bg-white/85 px-2.5 py-0.5 text-[0.66rem] font-medium text-[var(--color-text-muted)] sm:inline-block">
            Hover or click a cluster
          </span>
        )}
      </div>

      {/* 120fps Hardware-Accelerated Canvas Layer */}
      <canvas
        ref={canvasRef}
        onPointerMove={handleCanvasPointerMove}
        onPointerLeave={handleCanvasPointerLeave}
        onClick={handleCanvasClick}
        aria-label="Interactive orbital electronics topic constellation"
        className={`block h-full w-full touch-manipulation ${
          hoveredClusterId && !expandedClusterId
            ? "cursor-pointer"
            : "cursor-default"
        }`}
      />

      {/* Cluster Hover Floating Preview Card */}
      <AnimatePresence>
        {hoveredCluster && clampedPreviewStyle && !expandedCluster && (
          <div
            style={{
              transform: `translate3d(${clampedPreviewStyle.left}px, ${clampedPreviewStyle.top}px, 0)`,
              width: clampedPreviewStyle.width,
            }}
            className="pointer-events-none absolute top-0 left-0 z-20"
          >
            <motion.div
              key={`preview-${hoveredCluster.id}`}
              initial={
                shouldReduce ? { opacity: 1 } : { opacity: 0, y: 4, scale: 0.97 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                shouldReduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.97 }
              }
              transition={
                shouldReduce
                  ? { duration: 0 }
                  : { duration: 0.14, ease: EXEC_EASE }
              }
              className="rounded-xl border border-[var(--color-border)] bg-white/96 p-3 shadow-[var(--shadow-tray)] backdrop-blur-md"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="rounded px-1.5 py-0.5 text-[0.65rem] font-bold uppercase"
                  style={{
                    backgroundColor: hoveredCluster.glowHex,
                    color: hoveredCluster.accentHex,
                  }}
                >
                  {hoveredCluster.badge}
                </span>
                <span className="text-[0.68rem] font-medium text-[var(--color-text-muted)]">
                  {hoveredCluster.nodes.length} nodes · Click to expand
                </span>
              </div>
              <div className="mt-1 text-sm font-semibold text-[var(--color-text-primary)]">
                {hoveredCluster.title}
              </div>
              <div className="mt-1 truncate rounded border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2 py-1 font-mono text-[0.7rem] text-[var(--color-accent)]">
                {hoveredCluster.coreFormula}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Expanded Constellation Interactive Connected Web Overlay */}
      <AnimatePresence>
        {expandedCluster && expandedLayout && (
          <motion.div
            key={`expanded-${expandedCluster.id}`}
            initial={shouldReduce ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={
              shouldReduce
                ? { duration: 0 }
                : { duration: 0.2, ease: EXEC_EASE }
            }
            className="pointer-events-none absolute inset-0 z-20"
          >
            {/* Central Expanded Cluster Hub */}
            <div
              style={{ left: expandedLayout.hubX, top: expandedLayout.hubY }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            >
              <motion.div
                initial={
                  shouldReduce ? { scale: 1 } : { scale: 0.85, opacity: 0 }
                }
                animate={{ scale: 1, opacity: 1 }}
                transition={shouldReduce ? { duration: 0 } : EXEC_SPRING}
                style={{ borderColor: expandedCluster.accentHex }}
                className="pointer-events-auto flex max-w-[140px] flex-col items-center rounded-xl border bg-white/96 px-3 py-2 text-center shadow-[var(--shadow-card-hover)] backdrop-blur-sm"
              >
                <span
                  className="text-[0.62rem] font-bold tracking-wider uppercase"
                  style={{ color: expandedCluster.accentHex }}
                >
                  {expandedCluster.badge}
                </span>
                <span className="mt-0.5 text-xs leading-tight font-bold text-[var(--color-text-primary)]">
                  {expandedCluster.shortLabel}
                </span>
              </motion.div>
            </div>

            {/* 8 Interactive Satellite Property Nodes */}
            {expandedLayout.items.map((item, idx) => {
              const isSelected = activeSubNodeId === item.node.id;
              return (
                <div
                  key={item.node.id}
                  style={{ left: item.x, top: item.y }}
                  className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                >
                  <motion.button
                    type="button"
                    data-orbital-subnode={item.node.id}
                    initial={
                      shouldReduce
                        ? { opacity: 1, scale: 1 }
                        : {
                            opacity: 0,
                            scale: 0.65,
                            x: expandedLayout.hubX - item.x,
                            y: expandedLayout.hubY - item.y,
                          }
                    }
                    animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                    exit={
                      shouldReduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }
                    }
                    transition={
                      shouldReduce
                        ? { duration: 0 }
                        : { ...EXEC_SPRING, delay: idx * 0.018 }
                    }
                    onMouseEnter={() => setActiveSubNodeId(item.node.id)}
                    onFocus={() => setActiveSubNodeId(item.node.id)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSubNodeId(item.node.id);
                    }}
                    style={{
                      borderColor: isSelected
                        ? expandedCluster.accentHex
                        : undefined,
                      backgroundColor: isSelected
                        ? expandedCluster.accentHex
                        : undefined,
                    }}
                    className={`pointer-events-auto max-w-[114px] cursor-pointer truncate rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold whitespace-nowrap shadow-xs transition-colors duration-150 sm:max-w-[155px] sm:px-3 sm:text-xs ${
                      isSelected
                        ? "text-white shadow-[var(--shadow-card)]"
                        : "border-[var(--color-border)] bg-white/95 text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
                    }`}
                  >
                    {item.node.label}
                  </motion.button>
                </div>
              );
            })}

            {/* Mini-Card for Active / Hovered Expanded Property Node */}
            {activeSubNode && activeSubNodeCoords && (
              <motion.div
                key={`minicard-${activeSubNode.id}`}
                initial={shouldReduce ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={shouldReduce ? { duration: 0 } : { duration: 0.15, ease: EXEC_EASE }}
                onClick={(e) => e.stopPropagation()}
                className="pointer-events-auto absolute right-3 bottom-12 left-3 z-30 mx-auto max-w-[400px] rounded-xl border border-[var(--color-border)] bg-white/98 p-3 shadow-[var(--shadow-tray)] backdrop-blur-md sm:right-4 sm:bottom-12 sm:left-auto sm:mx-0 sm:w-[310px]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: expandedCluster.accentHex }}
                      />
                      <span className="truncate text-xs font-bold text-[var(--color-text-primary)] sm:text-sm">
                        {activeSubNode.label}
                      </span>
                    </div>
                    <p className="mt-0.5 mb-0 text-[0.72rem] leading-snug text-[var(--color-text-secondary)]">
                      {activeSubNode.summary}
                    </p>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1.5">
                  <code className="min-w-0 truncate font-mono text-[0.72rem] font-semibold text-[var(--color-text-primary)]">
                    {activeSubNode.formula}
                  </code>
                  <Link
                    href={activeSubNode.href}
                    className="shrink-0 rounded-md bg-[var(--color-accent)] px-2.5 py-1 text-[0.7rem] font-semibold whitespace-nowrap text-white no-underline transition-colors hover:bg-[var(--color-accent-hover)]"
                  >
                    Explore / Practice →
                  </Link>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Accessible Cluster Selector Strip (Keyboard & Mobile Quick-Jump) */}
      <div
        role="toolbar"
        aria-label="Orbital topic clusters"
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-1.5 overflow-x-auto border-t border-[var(--color-border)]/80 bg-white/88 px-3 py-2 backdrop-blur-sm"
      >
        {ORBITAL_CLUSTERS.map((cluster) => {
          const isActive = expandedClusterId === cluster.id;
          return (
            <button
              key={cluster.id}
              type="button"
              data-orbital-pill={cluster.id}
              aria-pressed={isActive}
              onClick={() => {
                if (isActive) {
                  collapseConstellation();
                } else {
                  expandCluster(cluster.id);
                }
              }}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[0.68rem] font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? "text-white"
                  : "border-[var(--color-border)] bg-[var(--color-bg-base)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)]/60 hover:text-[var(--color-text-primary)]"
              }`}
              style={
                isActive
                  ? {
                      backgroundColor: cluster.accentHex,
                      borderColor: cluster.accentHex,
                    }
                  : undefined
              }
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{
                  backgroundColor: isActive ? "#ffffff" : cluster.accentHex,
                }}
              />
              <span>{cluster.shortLabel}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
