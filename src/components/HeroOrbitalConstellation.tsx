"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ORBITAL_CLUSTERS,
  type OrbitalCluster,
  type OrbitalSubNode,
} from "@/data/orbitalTopics";
import { EXEC_SPRING } from "@/components/MotionPrimitives";

interface CloudParticle {
  angle: number;
  distRatio: number;
  radius: number;
  driftSpeed: number;
  radialFreq: number;
  radialPhase: number;
  alpha: number;
  tone: "accent" | "glow" | "slate";
}

interface ProjectedCluster {
  cluster: OrbitalCluster;
  x: number;
  y: number;
  zDepth: number;
  depthScale: number;
  depthAlpha: number;
  hitRadius: number;
}

interface ExpandedNodePoint {
  node: OrbitalSubNode;
  x: number;
  y: number;
  angle: number;
}

interface ExpandedLayout {
  hubX: number;
  hubY: number;
  nodeRx: number;
  nodeRy: number;
  isCompact: boolean;
  points: ExpandedNodePoint[];
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 59, g: 95, b: 148 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const CLOUD_PARTICLES_BY_CLUSTER: Record<string, readonly CloudParticle[]> =
  Object.fromEntries(
    ORBITAL_CLUSTERS.map((cluster, clusterIdx) => {
      const rand = createSeededRandom(7919 + clusterIdx * 313);
      const count = 19 + (clusterIdx % 5); // 19..23 micro-dots per organic cloud
      const dots: CloudParticle[] = Array.from({ length: count }, (_, idx) => {
        const baseAngle =
          (idx / count) * Math.PI * 2 + (rand() - 0.5) * 0.42;
        const shellBias = idx < count * 0.35 ? 0.34 : 0.72;
        const distRatio = shellBias + rand() * 0.62;
        const radius = 1.05 + rand() * 1.95;
        const driftSpeed =
          (rand() > 0.5 ? 1 : -1) * (0.14 + rand() * 0.28);
        const radialFreq = 0.75 + rand() * 1.25;
        const radialPhase = rand() * Math.PI * 2;
        const alpha = 0.28 + rand() * 0.58;
        const toneRoll = rand();
        const tone: CloudParticle["tone"] =
          toneRoll < 0.55 ? "accent" : toneRoll < 0.84 ? "glow" : "slate";
        return {
          angle: baseAngle,
          distRatio,
          radius,
          driftSpeed,
          radialFreq,
          radialPhase,
          alpha,
          tone,
        };
      });
      return [cluster.id, dots];
    })
  );

function getExpandedLayout(
  width: number,
  height: number,
  cluster: OrbitalCluster
): ExpandedLayout {
  const isCompact = width < 520;
  const reservedBottom = isCompact ? 164 : 148;
  const topPadding = isCompact ? 24 : 28;
  const ringBandHeight = Math.max(180, height - reservedBottom - topPadding);

  const hubX = width * 0.5;
  const hubY = topPadding + ringBandHeight * 0.5;

  const pillHalfW = isCompact ? 54 : 74;
  const maxRx = Math.max(82, width * 0.5 - pillHalfW - 14);
  const nodeRx = Math.min(maxRx, isCompact ? width * 0.34 : Math.min(width * 0.35, 245));
  const nodeRy = Math.max(68, Math.min((ringBandHeight - 40) * 0.5, isCompact ? 116 : 148));

  const count = cluster.nodes.length;
  const startAngle = -Math.PI * 0.5 + Math.PI / count;
  const points: ExpandedNodePoint[] = cluster.nodes.map((node, index) => {
    const angle = startAngle + (index / count) * Math.PI * 2;
    return {
      node,
      angle,
      x: hubX + Math.cos(angle) * nodeRx,
      y: hubY + Math.sin(angle) * nodeRy,
    };
  });

  return {
    hubX,
    hubY,
    nodeRx,
    nodeRy,
    isCompact,
    points,
  };
}

function getClusterProjection(
  cluster: OrbitalCluster,
  orbitTime: number,
  width: number,
  height: number,
  pointerX: number,
  pointerY: number
): ProjectedCluster {
  const outerRx = Math.min(width * 0.48, 430);
  const rx = cluster.ringIndex === 0 ? outerRx * 0.67 : outerRx;
  const ry = rx * 0.36;

  const centerX = width * 0.5 + pointerX * 9;
  const centerY = height * 0.49 + pointerY * 7;

  const theta = cluster.initialAngleRad + orbitTime * cluster.orbitSpeed;
  const zDepth = Math.sin(theta); // -1 (back) to +1 (front)

  const foreshorten = 0.92 + 0.08 * zDepth;
  const x = centerX + Math.cos(theta) * rx * foreshorten;
  const y = centerY + zDepth * ry;

  // True 3D perspective depth: 0.78x back -> 1.12x front
  const depthScale = 0.95 + 0.17 * zDepth;
  const depthAlpha = 0.71 + 0.29 * zDepth; // 0.42 back -> 1.00 front
  const hitRadius = (width < 520 ? 34 : 42) * depthScale;

  return {
    cluster,
    x,
    y,
    zDepth,
    depthScale,
    depthAlpha,
    hitRadius,
  };
}

function drawTiltedOrbitRings(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  pointerX: number,
  pointerY: number,
  zoomScale: number,
  alphaScale: number
): void {
  if (alphaScale <= 0.01) return;

  const outerRx = Math.min(width * 0.48, 430) * zoomScale;
  const ringRadii = [outerRx * 0.67, outerRx];
  const centerX = width * 0.5 + pointerX * 9;
  const centerY = height * 0.49 + pointerY * 7;

  ctx.save();

  // Subtle equatorial reference axis across tilted orbital plane
  const axisRx = outerRx * 1.12;
  ctx.beginPath();
  ctx.moveTo(centerX - axisRx, centerY);
  ctx.lineTo(centerX + axisRx, centerY);
  ctx.strokeStyle = `rgba(100, 116, 139, ${(0.075 * alphaScale).toFixed(3)})`;
  ctx.lineWidth = 1;
  ctx.stroke();

  ringRadii.forEach((rx, ringIdx) => {
    const ry = rx * 0.36;

    // Back arc (pi -> 2pi): softer and thinner
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.strokeStyle = `rgba(71, 85, 105, ${((ringIdx === 0 ? 0.095 : 0.07) * alphaScale).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Front arc (0 -> pi): crisper foreground perspective line
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, rx, ry, 0, 0, Math.PI);
    ctx.strokeStyle = `rgba(51, 65, 85, ${((ringIdx === 0 ? 0.21 : 0.16) * alphaScale).toFixed(3)})`;
    ctx.lineWidth = ringIdx === 0 ? 1.2 : 1.05;
    ctx.stroke();
  });

  ctx.restore();
}

function drawSculpturalEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  pointerX: number,
  pointerY: number,
  alphaScale: number,
  timeSec: number
): void {
  if (alphaScale <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alphaScale;

  const radius = 34;

  // Ambient soft slate/indigo aura behind emblem
  const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, 74);
  aura.addColorStop(0, "rgba(59, 95, 148, 0.14)");
  aura.addColorStop(0.55, "rgba(42, 122, 120, 0.05)");
  aura.addColorStop(1, "rgba(59, 95, 148, 0)");
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.fill();

  // Outer reticle ticks (subtle architectural calibration ring)
  const tickR1 = radius + 8;
  const tickR2 = radius + 12;
  ctx.strokeStyle = "rgba(71, 85, 105, 0.22)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 + timeSec * 0.03;
    const isMajor = i % 6 === 0;
    const rOut = isMajor ? tickR2 + 2 : tickR2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * tickR1, cy + Math.sin(a) * tickR1);
    ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
    ctx.stroke();
  }

  // Sculptural glass/slate medallion base with cursor-reactive specular lighting
  const specX = cx + pointerX * 14 - 8;
  const specY = cy + pointerY * 14 - 10;
  const glassGrad = ctx.createRadialGradient(
    specX,
    specY,
    2,
    cx,
    cy,
    radius + 2
  );
  glassGrad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
  glassGrad.addColorStop(0.55, "rgba(241, 245, 249, 0.92)");
  glassGrad.addColorStop(1, "rgba(226, 232, 240, 0.88)");

  ctx.save();
  ctx.shadowColor = "rgba(15, 23, 42, 0.10)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = glassGrad;
  ctx.fill();
  ctx.restore();

  // Cursor-oriented specular rim highlight
  const rimAngle = Math.atan2(pointerY || -0.6, pointerX || -0.6);
  const rimGrad = ctx.createLinearGradient(
    cx + Math.cos(rimAngle) * radius,
    cy + Math.sin(rimAngle) * radius,
    cx - Math.cos(rimAngle) * radius,
    cy - Math.sin(rimAngle) * radius
  );
  rimGrad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
  rimGrad.addColorStop(0.45, "rgba(59, 95, 148, 0.42)");
  rimGrad.addColorStop(1, "rgba(100, 116, 139, 0.25)");

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Inner recessed circuit hairline ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 5.5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(71, 85, 105, 0.18)";
  ctx.lineWidth = 0.9;
  ctx.stroke();

  // 4 architectural circuit bond pins on cardinal directions
  const pinInner = radius - 5.5;
  const pinOuter = radius + 4;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const px = cx + Math.cos(a) * pinOuter;
    const py = cy + Math.sin(a) * pinOuter;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * pinInner, cy + Math.sin(a) * pinInner);
    ctx.lineTo(px, py);
    ctx.strokeStyle = "rgba(59, 95, 148, 0.34)";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(px, py, 1.7, 0, Math.PI * 2);
    ctx.fillStyle = "#3b5f94";
    ctx.fill();
  }

  // Crisp "EX" sculptural circuit monogram
  ctx.fillStyle = "#1e293b";
  ctx.font =
    '700 17px var(--font-display), "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("EX", cx, cy + 0.5);

  // Subtle accent trace dot beside X
  ctx.beginPath();
  ctx.arc(cx + 13.5, cy - 8.5, 1.75, 0, Math.PI * 2);
  ctx.fillStyle = "#2a7a78";
  ctx.fill();

  ctx.restore();
}

function drawParticleCloudCluster(
  ctx: CanvasRenderingContext2D,
  proj: ProjectedCluster,
  timeSec: number,
  isHovered: boolean,
  isDimmed: boolean,
  labelFade: number
): void {
  const { cluster, x, y, depthScale, depthAlpha } = proj;
  const particles = CLOUD_PARTICLES_BY_CLUSTER[cluster.id] ?? [];
  const effectiveAlpha = depthAlpha * (isDimmed ? 0.35 : 1);
  if (effectiveAlpha <= 0.02) return;

  ctx.save();

  const hoverScale = isHovered ? 1.18 : 1;
  const cloudRadius = 28 * depthScale * hoverScale;

  // Soft muted luminous halo behind particle cloud
  const haloR = cloudRadius * (isHovered ? 2.1 : 1.72);
  const haloGrad = ctx.createRadialGradient(x, y, 2, x, y, haloR);
  haloGrad.addColorStop(
    0,
    rgba(cluster.accentHex, (isHovered ? 0.25 : 0.14) * effectiveAlpha)
  );
  haloGrad.addColorStop(
    0.55,
    rgba(cluster.glowHex, (isHovered ? 0.11 : 0.05) * effectiveAlpha)
  );
  haloGrad.addColorStop(1, rgba(cluster.glowHex, 0));
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(x, y, haloR, 0, Math.PI * 2);
  ctx.fill();

  // Organic drifting micro-dot particle cloud (19-23 particles per cluster)
  const prominentPoints: Array<{ px: number; py: number }> = [];
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    const angle = p.angle + timeSec * p.driftSpeed;
    const radialBreath =
      1 + 0.14 * Math.sin(timeSec * p.radialFreq + p.radialPhase);
    const r = p.distRatio * cloudRadius * radialBreath;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r * 0.84;

    if (i < 7) {
      prominentPoints.push({ px, py });
    }

    const dotColor =
      p.tone === "accent"
        ? cluster.accentHex
        : p.tone === "glow"
          ? cluster.glowHex
          : "#64748b";

    const dotAlpha = p.alpha * effectiveAlpha * (isHovered ? 1.1 : 0.9);
    const dotRadius = p.radius * depthScale * (isHovered ? 1.12 : 1);

    ctx.beginPath();
    ctx.arc(px, py, dotRadius, 0, Math.PI * 2);
    ctx.fillStyle = rgba(dotColor, dotAlpha);
    ctx.fill();
  }

  // Fine hairline filaments connecting prominent micro-dots when hovered or in front
  if (isHovered || proj.zDepth > 0.25) {
    const webAlpha =
      (isHovered ? 0.32 : (proj.zDepth - 0.25) * 0.14) * effectiveAlpha;
    if (webAlpha > 0.015) {
      ctx.strokeStyle = rgba(cluster.accentHex, webAlpha);
      ctx.lineWidth = 0.75;
      for (let i = 0; i < prominentPoints.length; i++) {
        const pt = prominentPoints[i];
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(pt.px, pt.py);
        ctx.stroke();
      }
    }
  }

  // Sculpted cluster core jewel
  const coreRadius = (isHovered ? 9.5 : 7.6) * depthScale;
  ctx.beginPath();
  ctx.arc(x, y, coreRadius, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255, 255, 255, ${(0.96 * effectiveAlpha).toFixed(3)})`;
  ctx.fill();
  ctx.lineWidth = (isHovered ? 2.1 : 1.5) * depthScale;
  ctx.strokeStyle = rgba(cluster.accentHex, 0.92 * effectiveAlpha);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, coreRadius * 0.44, 0, Math.PI * 2);
  ctx.fillStyle = rgba(cluster.accentHex, effectiveAlpha);
  ctx.fill();

  // Crisp architectural cluster label anchored neatly under/beside the core
  if (labelFade > 0.04) {
    const labelAlpha = Math.min(1, effectiveAlpha * labelFade);
    const fontSize = Math.round(11.5 * Math.max(0.88, depthScale));
    ctx.font = `600 ${fontSize}px var(--font-display), "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const labelY = y + coreRadius + 10 * depthScale;
    const textWidth = ctx.measureText(cluster.shortLabel).width;
    const pillW = textWidth + 16;
    const pillH = fontSize + 9;
    const pillX = x - pillW * 0.5;
    const pillY = labelY - 3;

    // Subtle frosted paper pill behind text so label remains legible over orbit rings
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 999);
    ctx.fillStyle = `rgba(255, 255, 255, ${(
      (isHovered ? 0.96 : 0.82) *
      labelAlpha
    ).toFixed(3)})`;
    ctx.fill();
    ctx.strokeStyle = isHovered
      ? rgba(cluster.accentHex, 0.55 * labelAlpha)
      : `rgba(203, 213, 225, ${(0.75 * labelAlpha).toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = isHovered
      ? rgba(cluster.accentHex, labelAlpha)
      : `rgba(30, 41, 59, ${(0.92 * labelAlpha).toFixed(3)})`;
    ctx.fillText(cluster.shortLabel, x, labelY + 1);
  }

  ctx.restore();
}

function drawCurvedExpandedConstellation(
  ctx: CanvasRenderingContext2D,
  cluster: OrbitalCluster,
  hubStartX: number,
  hubStartY: number,
  layout: ExpandedLayout,
  expandBlend: number,
  activeSubNodeId: string | null,
  timeSec: number
): void {
  const ease = expandBlend * expandBlend * (3 - 2 * expandBlend);
  if (ease <= 0.01) return;

  const curHubX = hubStartX + (layout.hubX - hubStartX) * ease;
  const curHubY = hubStartY + (layout.hubY - hubStartY) * ease;

  ctx.save();

  // Subtle ambient halo behind the expanded constellation hub
  const hubGlow = ctx.createRadialGradient(
    curHubX,
    curHubY,
    8,
    curHubX,
    curHubY,
    layout.nodeRx * 1.18
  );
  hubGlow.addColorStop(0, rgba(cluster.accentHex, 0.1 * ease));
  hubGlow.addColorStop(0.6, rgba(cluster.glowHex, 0.04 * ease));
  hubGlow.addColorStop(1, rgba(cluster.glowHex, 0));
  ctx.fillStyle = hubGlow;
  ctx.beginPath();
  ctx.arc(curHubX, curHubY, layout.nodeRx * 1.18, 0, Math.PI * 2);
  ctx.fill();

  // Soft guiding ellipse connecting the 8 expanded nodes
  if (ease > 0.25) {
    ctx.beginPath();
    ctx.ellipse(
      curHubX,
      curHubY,
      layout.nodeRx * ease,
      layout.nodeRy * ease,
      0,
      0,
      Math.PI * 2
    );
    ctx.strokeStyle = rgba(cluster.accentHex, 0.14 * ease);
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Draw curved quadratic Bezier filaments from hub to each node
  const count = layout.points.length;
  layout.points.forEach((pt, idx) => {
    const stagger = Math.max(
      0,
      Math.min(1, (ease - idx * 0.035) / (1 - idx * 0.035))
    );
    const nodeEase = stagger * stagger * (3 - 2 * stagger);
    const nx = curHubX + (pt.x - curHubX) * nodeEase;
    const ny = curHubY + (pt.y - curHubY) * nodeEase;

    const dx = nx - curHubX;
    const dy = ny - curHubY;
    const dist = Math.hypot(dx, dy) || 1;
    const ux = -dy / dist;
    const uy = dx / dist;

    // Gentle alternating/balanced Bezier curve offset
    const curveDir = idx % 2 === 0 ? 1 : -1;
    const curveMag = Math.min(34, dist * 0.18) * curveDir;
    const ctrlX = (curHubX + nx) * 0.5 + ux * curveMag;
    const ctrlY = (curHubY + ny) * 0.5 + uy * curveMag;

    const isSelected = pt.node.id === activeSubNodeId;

    // Cross-neighbor hairline filament
    const nextPt = layout.points[(idx + 1) % count];
    const nextNx = curHubX + (nextPt.x - curHubX) * ease;
    const nextNy = curHubY + (nextPt.y - curHubY) * ease;
    ctx.beginPath();
    ctx.moveTo(nx, ny);
    ctx.lineTo(nextNx, nextNy);
    ctx.strokeStyle = `rgba(100, 116, 139, ${(0.1 * ease).toFixed(3)})`;
    ctx.lineWidth = 0.8;
    ctx.stroke();

    // Primary curved quadratic Bezier filament
    ctx.beginPath();
    ctx.moveTo(curHubX, curHubY);
    ctx.quadraticCurveTo(ctrlX, ctrlY, nx, ny);
    ctx.strokeStyle = isSelected
      ? rgba(cluster.accentHex, 0.72 * ease)
      : rgba(cluster.accentHex, 0.24 * ease);
    ctx.lineWidth = isSelected ? 1.85 : 1.05;
    ctx.stroke();

    // Soft outer glow + traveling light pulse along hovered/selected Bezier edge
    if (isSelected && nodeEase > 0.45) {
      ctx.beginPath();
      ctx.moveTo(curHubX, curHubY);
      ctx.quadraticCurveTo(ctrlX, ctrlY, nx, ny);
      ctx.strokeStyle = rgba(cluster.accentHex, 0.16 * ease);
      ctx.lineWidth = 6;
      ctx.stroke();

      // Traveling light pulse bead + comet tail
      const pulseT = (timeSec * 0.72) % 1;
      for (let tail = 3; tail >= 0; tail--) {
        const t = pulseT - tail * 0.045;
        if (t < 0 || t > 1) continue;
        const omt = 1 - t;
        const px =
          omt * omt * curHubX + 2 * omt * t * ctrlX + t * t * nx;
        const py =
          omt * omt * curHubY + 2 * omt * t * ctrlY + t * t * ny;
        const falloff = tail === 0 ? 1 : 1 - tail * 0.25;

        if (tail === 0) {
          const beadGlow = ctx.createRadialGradient(px, py, 0.5, px, py, 10);
          beadGlow.addColorStop(0, rgba(cluster.accentHex, 0.65 * ease));
          beadGlow.addColorStop(1, rgba(cluster.accentHex, 0));
          ctx.fillStyle = beadGlow;
          ctx.beginPath();
          ctx.arc(px, py, 10, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(px, py, (tail === 0 ? 2.7 : 1.9 - tail * 0.35), 0, Math.PI * 2);
        ctx.fillStyle =
          tail === 0
            ? `rgba(255, 255, 255, ${(0.95 * ease).toFixed(3)})`
            : rgba(cluster.glowHex, 0.55 * falloff * ease);
        ctx.fill();

        if (tail === 0) {
          ctx.strokeStyle = rgba(cluster.accentHex, 0.9 * ease);
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }
    }

    // Node endpoint dot on canvas (always aligned with HTML pill center during expand)
    ctx.beginPath();
    ctx.arc(nx, ny, isSelected ? 5.2 : 3.6, 0, Math.PI * 2);
    ctx.fillStyle = isSelected
      ? cluster.accentHex
      : `rgba(255, 255, 255, ${(0.95 * ease).toFixed(3)})`;
    ctx.fill();
    ctx.strokeStyle = rgba(cluster.accentHex, (isSelected ? 0.95 : 0.6) * ease);
    ctx.lineWidth = 1.4;
    ctx.stroke();
  });

  // Expanded center hub medallion
  const hubRadius = (layout.isCompact ? 26 : 31) * Math.min(1, 0.72 + 0.28 * ease);
  const hubGrad = ctx.createRadialGradient(
    curHubX - 6,
    curHubY - 6,
    2,
    curHubX,
    curHubY,
    hubRadius
  );
  hubGrad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
  hubGrad.addColorStop(1, "rgba(241, 245, 249, 0.94)");

  ctx.save();
  ctx.shadowColor = rgba(cluster.accentHex, 0.16 * ease);
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(curHubX, curHubY, hubRadius, 0, Math.PI * 2);
  ctx.fillStyle = hubGrad;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(curHubX, curHubY, hubRadius, 0, Math.PI * 2);
  ctx.strokeStyle = rgba(cluster.accentHex, 0.68 * ease);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = cluster.accentHex;
  ctx.font = `700 ${layout.isCompact ? 9 : 10}px var(--font-mono), ui-monospace, monospace`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(cluster.shortLabel.toUpperCase(), curHubX, curHubY);

  ctx.restore();
}

export function HeroOrbitalConstellation() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [hoveredClusterId, setHoveredClusterId] = useState<string | null>(null);
  const [expandedClusterId, setExpandedClusterId] = useState<string | null>(
    null
  );
  const [activeSubNodeId, setActiveSubNodeId] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>(
    { width: 680, height: 520 }
  );
  const [hoverCardPos, setHoverCardPos] = useState<{
    x: number;
    y: number;
  } | null>(null);

  // Refs synced inside RAF loop — zero per-frame React state updates
  const pointerRef = useRef<{
    nx: number;
    ny: number;
    px: number;
    py: number;
    active: boolean;
  }>({ nx: 0, ny: 0, px: 340, py: 260, active: false });
  const hoveredRef = useRef<string | null>(null);
  const expandedRef = useRef<string | null>(null);
  const lastExpandedClusterRef = useRef<OrbitalCluster | null>(null);
  const activeSubNodeRef = useRef<string | null>(null);
  const orbitTimeRef = useRef<number>(0);
  const expandBlendRef = useRef<number>(0);
  const speedMultRef = useRef<number>(1);
  const stageSizeRef = useRef<{ width: number; height: number }>(stageSize);
  const projectedClustersRef = useRef<ProjectedCluster[]>([]);

  useEffect(() => {
    hoveredRef.current = hoveredClusterId;
  }, [hoveredClusterId]);

  useEffect(() => {
    expandedRef.current = expandedClusterId;
    if (expandedClusterId) {
      const found =
        ORBITAL_CLUSTERS.find((c) => c.id === expandedClusterId) ?? null;
      if (found) lastExpandedClusterRef.current = found;
    }
  }, [expandedClusterId]);

  useEffect(() => {
    activeSubNodeRef.current = activeSubNodeId;
  }, [activeSubNodeId]);

  // Escape collapses expanded constellation smoothly back to rotating orbit
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && expandedRef.current) {
        setExpandedClusterId(null);
        setActiveSubNodeId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Main 120fps delta-time canvas loop + ResizeObserver
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;
    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionQuery.addEventListener("change", handleMotionChange);

    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncCanvasDimensions = (w: number, h: number) => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const safeW = Math.max(280, Math.round(w));
      const safeH = Math.max(360, Math.round(h));
      stageSizeRef.current = { width: safeW, height: safeH };
      canvas.width = Math.round(safeW * dpr);
      canvas.height = Math.round(safeH * dpr);
      canvas.style.width = `${safeW}px`;
      canvas.style.height = `${safeH}px`;
      setStageSize({ width: safeW, height: safeH });
    };

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      syncCanvasDimensions(entry.contentRect.width, entry.contentRect.height);
    });
    observer.observe(stage);

    const initialRect = stage.getBoundingClientRect();
    syncCanvasDimensions(initialRect.width || 680, initialRect.height || 520);

    let rafId = 0;
    let prevMs = performance.now();

    const frame = (nowMs: number) => {
      const rawDt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) / 1000));
      prevMs = nowMs;
      const nowSec = nowMs / 1000;

      const { width, height } = stageSizeRef.current;
      const isExpanded = Boolean(expandedRef.current);
      const isHovered = Boolean(hoveredRef.current);

      // Smooth speed damping on hover/expand
      const targetSpeed = reducedMotion
        ? 0
        : isExpanded
          ? 0
          : isHovered
            ? 0.14
            : 1;
      const dampRate = 1 - Math.exp(-6.5 * rawDt);
      speedMultRef.current += (targetSpeed - speedMultRef.current) * dampRate;
      orbitTimeRef.current += rawDt * speedMultRef.current;

      // Smooth fluid zoom lerp (0 = 3D orbit, 1 = expanded 8-node web)
      const targetExpand = isExpanded ? 1 : 0;
      if (reducedMotion) {
        expandBlendRef.current = targetExpand;
      } else {
        const lerpRate = 1 - Math.exp(-8.8 * rawDt);
        expandBlendRef.current +=
          (targetExpand - expandBlendRef.current) * lerpRate;
        if (Math.abs(targetExpand - expandBlendRef.current) < 0.002) {
          expandBlendRef.current = targetExpand;
        }
      }
      const expandBlend = expandBlendRef.current;
      const easeExpand =
        expandBlend * expandBlend * (3 - 2 * expandBlend);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const pointer = pointerRef.current;
      const pointerX = reducedMotion ? 0 : pointer.nx;
      const pointerY = reducedMotion ? 0 : pointer.ny;

      // Subtle atmospheric pointer ambient radial glow (canvas remains transparent otherwise)
      if (pointer.active && !reducedMotion) {
        const spot = ctx.createRadialGradient(
          pointer.px,
          pointer.py,
          8,
          pointer.px,
          pointer.py,
          210
        );
        spot.addColorStop(0, "rgba(59, 95, 148, 0.075)");
        spot.addColorStop(0.55, "rgba(42, 122, 120, 0.025)");
        spot.addColorStop(1, "rgba(59, 95, 148, 0)");
        ctx.fillStyle = spot;
        ctx.beginPath();
        ctx.arc(pointer.px, pointer.py, 210, 0, Math.PI * 2);
        ctx.fill();
      }

      // Compute 3D cluster positions
      const projected = ORBITAL_CLUSTERS.map((cluster) =>
        getClusterProjection(
          cluster,
          orbitTimeRef.current,
          width,
          height,
          pointerX,
          pointerY
        )
      );
      projectedClustersRef.current = projected;

      // Draw tilted orbital rings zooming outward smoothly as a cluster expands
      const orbitRingZoom = 1 + easeExpand * 0.42;
      const orbitFade = Math.max(0, 1 - easeExpand * 1.18);
      drawTiltedOrbitRings(
        ctx,
        width,
        height,
        pointerX,
        pointerY,
        orbitRingZoom,
        orbitFade
      );

      // Center coordinates for EX medallion
      const centerX = width * 0.5 + pointerX * 9;
      const centerY = height * 0.49 + pointerY * 7;

      const activeClusterForExpand =
        (expandedRef.current
          ? ORBITAL_CLUSTERS.find((c) => c.id === expandedRef.current)
          : lastExpandedClusterRef.current) ?? null;

      // Depth-sort clusters back-to-front by zDepth
      const sorted = [...projected].sort((a, b) => a.zDepth - b.zDepth);

      // Draw back-arc clusters (zDepth <= 0) behind central emblem
      for (const item of sorted) {
        if (item.zDepth > 0) continue;
        const isSelectedForZoom =
          activeClusterForExpand?.id === item.cluster.id && expandBlend > 0.01;
        if (isSelectedForZoom) continue;

        const zoomOut = 1 + easeExpand * 0.72;
        const zoomedProj: ProjectedCluster =
          easeExpand > 0.01
            ? {
                ...item,
                x: centerX + (item.x - centerX) * zoomOut,
                y: centerY + (item.y - centerY) * zoomOut,
                depthAlpha: item.depthAlpha * Math.max(0, 1 - easeExpand * 1.35),
              }
            : item;

        drawParticleCloudCluster(
          ctx,
          zoomedProj,
          nowSec,
          hoveredRef.current === item.cluster.id && expandBlend < 0.15,
          Boolean(hoveredRef.current) &&
            hoveredRef.current !== item.cluster.id &&
            expandBlend < 0.15,
          orbitFade
        );
      }

      // Draw central sculptural EX monogram (fades out cleanly as expanded cluster zooms in)
      drawSculpturalEmblem(
        ctx,
        centerX,
        centerY,
        pointerX,
        pointerY,
        orbitFade,
        nowSec
      );

      // Draw front-arc clusters (zDepth > 0) in front of central emblem
      for (const item of sorted) {
        if (item.zDepth <= 0) continue;
        const isSelectedForZoom =
          activeClusterForExpand?.id === item.cluster.id && expandBlend > 0.01;
        if (isSelectedForZoom) continue;

        const zoomOut = 1 + easeExpand * 0.72;
        const zoomedProj: ProjectedCluster =
          easeExpand > 0.01
            ? {
                ...item,
                x: centerX + (item.x - centerX) * zoomOut,
                y: centerY + (item.y - centerY) * zoomOut,
                depthAlpha: item.depthAlpha * Math.max(0, 1 - easeExpand * 1.35),
              }
            : item;

        drawParticleCloudCluster(
          ctx,
          zoomedProj,
          nowSec,
          hoveredRef.current === item.cluster.id && expandBlend < 0.15,
          Boolean(hoveredRef.current) &&
            hoveredRef.current !== item.cluster.id &&
            expandBlend < 0.15,
          orbitFade
        );
      }

      // Smoothly lerp the zooming cluster between its orbit spot and the expanded 8-node constellation
      if (activeClusterForExpand) {
        const orbitItem = projected.find(
          (p) => p.cluster.id === activeClusterForExpand.id
        );
        if (orbitItem) {
          if (expandBlend < 0.995) {
            const expandedLayout = getExpandedLayout(
              width,
              height,
              activeClusterForExpand
            );
            const lerpX =
              orbitItem.x + (expandedLayout.hubX - orbitItem.x) * easeExpand;
            const lerpY =
              orbitItem.y + (expandedLayout.hubY - orbitItem.y) * easeExpand;
            const lerpedCluster: ProjectedCluster = {
              ...orbitItem,
              x: lerpX,
              y: lerpY,
              depthScale: orbitItem.depthScale * (1 + easeExpand * 0.12),
              depthAlpha:
                (orbitItem.depthAlpha + (1 - orbitItem.depthAlpha) * easeExpand) *
                Math.max(0, 1 - easeExpand * 0.9),
            };
            drawParticleCloudCluster(
              ctx,
              lerpedCluster,
              nowSec,
              hoveredRef.current === activeClusterForExpand.id || easeExpand > 0.05,
              false,
              Math.max(0, 1 - easeExpand * 2.2)
            );
          }

          if (expandBlend > 0.01) {
            const expandedLayout = getExpandedLayout(
              width,
              height,
              activeClusterForExpand
            );
            drawCurvedExpandedConstellation(
              ctx,
              activeClusterForExpand,
              orbitItem.x,
              orbitItem.y,
              expandedLayout,
              expandBlend,
              activeSubNodeRef.current,
              nowSec
            );
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  const expandedCluster = useMemo(
    () => ORBITAL_CLUSTERS.find((c) => c.id === expandedClusterId) ?? null,
    [expandedClusterId]
  );

  const hoveredCluster = useMemo(
    () =>
      !expandedCluster && hoveredClusterId
        ? ORBITAL_CLUSTERS.find((c) => c.id === hoveredClusterId) ?? null
        : null,
    [expandedCluster, hoveredClusterId]
  );

  const expandedLayout = useMemo(() => {
    if (!expandedCluster) return null;
    return getExpandedLayout(
      stageSize.width,
      stageSize.height,
      expandedCluster
    );
  }, [expandedCluster, stageSize]);

  const activeSubNode = useMemo(() => {
    if (!expandedCluster) return null;
    return (
      expandedCluster.nodes.find((n) => n.id === activeSubNodeId) ??
      expandedCluster.nodes[0] ??
      null
    );
  }, [expandedCluster, activeSubNodeId]);

  const hitTestCluster = (
    clientX: number,
    clientY: number
  ): ProjectedCluster | null => {
    const stage = stageRef.current;
    if (!stage) return null;
    const rect = stage.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;

    // Prioritize front-most cluster on overlapping hit radii
    const candidates = [...projectedClustersRef.current].sort(
      (a, b) => b.zDepth - a.zDepth
    );
    for (const item of candidates) {
      const dist = Math.hypot(lx - item.x, ly - item.y);
      if (dist <= item.hitRadius) {
        return item;
      }
    }
    return null;
  };

  const openCluster = (cluster: OrbitalCluster) => {
    setExpandedClusterId(cluster.id);
    setHoveredClusterId(null);
    setHoverCardPos(null);
    setActiveSubNodeId(cluster.nodes[0]?.id ?? null);
  };

  const collapseOrbit = () => {
    setExpandedClusterId(null);
    setActiveSubNodeId(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const nx = ((px / Math.max(1, rect.width)) - 0.5) * 2;
    const ny = ((py / Math.max(1, rect.height)) - 0.5) * 2;

    pointerRef.current = { nx, ny, px, py, active: true };

    if (expandedRef.current) return;

    const hit = hitTestCluster(e.clientX, e.clientY);
    const nextHoverId = hit?.cluster.id ?? null;
    if (nextHoverId !== hoveredClusterId) {
      setHoveredClusterId(nextHoverId);
    }
    if (hit) {
      setHoverCardPos({ x: hit.x, y: hit.y });
    } else if (hoverCardPos !== null) {
      setHoverCardPos(null);
    }
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
    pointerRef.current.nx = 0;
    pointerRef.current.ny = 0;
    if (hoveredClusterId !== null) setHoveredClusterId(null);
    if (hoverCardPos !== null) setHoverCardPos(null);
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (expandedRef.current) {
      const target = e.target as HTMLElement;
      if (target.closest("[data-orbital-interactive]")) {
        return;
      }
      collapseOrbit();
      return;
    }

    const hit = hitTestCluster(e.clientX, e.clientY);
    if (hit) {
      openCluster(hit.cluster);
    }
  };

  // Safe clamped position for the cluster hover preview card
  const clampedHoverCardStyle = useMemo(() => {
    if (!hoveredCluster || !hoverCardPos) return null;
    const cardW = 248;
    const cardH = 104;
    const pad = 12;
    const placeAbove = hoverCardPos.y > stageSize.height * 0.55;
    const rawLeft = hoverCardPos.x - cardW * 0.5;
    const left = Math.max(
      pad,
      Math.min(stageSize.width - cardW - pad, rawLeft)
    );
    const rawTop = placeAbove
      ? hoverCardPos.y - cardH - 36
      : hoverCardPos.y + 42;
    const top = Math.max(
      pad,
      Math.min(stageSize.height - cardH - pad, rawTop)
    );
    return { left, top, width: cardW };
  }, [hoveredCluster, hoverCardPos, stageSize]);

  return (
    <div
      ref={stageRef}
      data-orbital-constellation="true"
      data-hovered-cluster={hoveredClusterId ?? ""}
      data-expanded-cluster={expandedClusterId ?? ""}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleStageClick}
      className="relative h-[470px] w-full select-none sm:h-[510px] lg:h-[540px]"
      style={{
        cursor: hoveredCluster && !expandedCluster ? "pointer" : "default",
      }}
    >
      {/* Seamless masked canvas layer — outer edges feather softly into hero surface */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          maskImage:
            "radial-gradient(ellipse 76% 74% at 50% 49%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.68) 76%, rgba(0,0,0,0) 99%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 76% 74% at 50% 49%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.68) 76%, rgba(0,0,0,0) 99%)",
        }}
      >
        <canvas
          ref={canvasRef}
          aria-label="Interactive 3D orbital electronics topic constellation"
          className="block h-full w-full"
        />
      </div>

      {/* Unobtrusive screen-reader / keyboard-focus triggers for every orbital cluster */}
      {!expandedCluster && (
        <div className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:top-3 focus-within:left-3 focus-within:z-30 focus-within:flex focus-within:flex-wrap focus-within:gap-1.5">
          {ORBITAL_CLUSTERS.map((cluster) => (
            <button
              key={cluster.id}
              type="button"
              data-orbital-trigger={cluster.id}
              onClick={(e) => {
                e.stopPropagation();
                openCluster(cluster);
              }}
              className="rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-primary)] shadow-sm"
            >
              Inspect {cluster.title}
            </button>
          ))}
        </div>
      )}

      {/* Floating preview card on cluster hover in orbital mode */}
      <AnimatePresence>
        {hoveredCluster && clampedHoverCardStyle && !expandedCluster && (
          <motion.div
            key={hoveredCluster.id}
            initial={{ opacity: 0, y: 6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={EXEC_SPRING}
            className="pointer-events-none absolute z-20 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)]/95 p-3 shadow-[var(--shadow-card)] backdrop-blur-md"
            style={{
              left: clampedHoverCardStyle.left,
              top: clampedHoverCardStyle.top,
              width: clampedHoverCardStyle.width,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--color-text-primary)]">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: hoveredCluster.accentHex }}
                />
                {hoveredCluster.title}
              </span>
              <span className="rounded-full bg-[var(--color-bg-muted)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-text-secondary)]">
                {hoveredCluster.nodes.length} nodes
              </span>
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-[var(--color-text-primary)]">
              {hoveredCluster.coreFormula}
            </p>
            <p className="mt-1 text-[10px] text-[var(--color-text-muted)]">
              Click cluster to expand web
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Expanded 8-node web interactive pills + docked zero-overlap bottom detail card */}
      <AnimatePresence>
        {expandedCluster && expandedLayout && (
          <motion.div
            key={`expanded-${expandedCluster.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="pointer-events-none absolute inset-0 z-20"
          >
            {/* 8 radial satellite property pills pinned cleanly to upper ring band */}
            {expandedLayout.points.map((pt, index) => {
              const isSelected = activeSubNode?.id === pt.node.id;
              return (
                <div
                  key={pt.node.id}
                  data-orbital-interactive="true"
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: pt.x, top: pt.y }}
                >
                  <motion.button
                    type="button"
                    data-orbital-subnode={pt.node.id}
                    initial={{ opacity: 0, scale: 0.72 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{
                      ...EXEC_SPRING,
                      delay: 0.06 + index * 0.025,
                    }}
                    onMouseEnter={() => setActiveSubNodeId(pt.node.id)}
                    onFocus={() => setActiveSubNodeId(pt.node.id)}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveSubNodeId(pt.node.id);
                    }}
                    className={`rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors sm:px-3 sm:text-xs ${
                      isSelected
                        ? "border-[var(--color-accent)] bg-[var(--color-accent)] text-white shadow-sm"
                        : "border-[var(--color-border)] bg-[var(--color-bg-surface)]/95 text-[var(--color-text-primary)] shadow-[var(--shadow-card)] hover:border-[var(--color-accent)]/50"
                    }`}
                  >
                    {pt.node.label}
                  </motion.button>
                </div>
              );
            })}

            {/* Zero-overlap bottom-center docked detail card outside the entire 8-node ring */}
            {activeSubNode && (
              <div
                data-orbital-interactive="true"
                className="pointer-events-auto absolute inset-x-2 bottom-2 z-30 flex justify-center sm:inset-x-4 sm:bottom-3"
              >
                <motion.div
                  key={activeSubNode.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={EXEC_SPRING}
                  className="w-full max-w-[560px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-surface)]/96 p-3 shadow-[var(--shadow-card)] backdrop-blur-md sm:px-4 sm:py-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold tracking-wide text-[var(--color-text-muted)] uppercase">
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: expandedCluster.accentHex }}
                        />
                        <span>{expandedCluster.title}</span>
                      </div>
                      <h3 className="mt-0.5 truncate text-sm font-semibold text-[var(--color-text-primary)]">
                        {activeSubNode.label}
                      </h3>
                    </div>

                    <button
                      type="button"
                      data-orbital-close="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        collapseOrbit();
                      }}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--color-border)] bg-[var(--color-bg-base)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.75}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3 w-3"
                      >
                        <path d="M3 6.5a5.5 5.5 0 1 1 1.4 5.2" />
                        <path d="M3 3v3.5h3.5" />
                      </svg>
                      <span>Back to Orbit</span>
                    </button>
                  </div>

                  <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-mono text-xs font-medium text-[var(--color-text-primary)]">
                        {activeSubNode.formula}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--color-text-secondary)]">
                        {activeSubNode.summary}
                      </p>
                    </div>

                    <Link
                      href={activeSubNode.href}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[var(--color-accent)] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-accent-hover)]"
                    >
                      <span>Explore / Practice</span>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 16 16"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.85}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-3.5 w-3.5"
                      >
                        <path d="M3.5 8h9" />
                        <path d="M8.5 4l4 4-4 4" />
                      </svg>
                    </Link>
                  </div>
                </motion.div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default HeroOrbitalConstellation;

