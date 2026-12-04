import { formatDuration } from "@/services/quizService";
import type { QuizAnalyticsSummary, QuizAttemptRecord } from "@/types/quiz";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function bandColor(band: "Strong" | "Moderate" | "Needs Revision"): string {
  switch (band) {
    case "Strong":
      return "#16a34a";
    case "Moderate":
      return "#d97706";
    case "Needs Revision":
    default:
      return "#e11d48";
  }
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

export async function exportResultCardPng(
  record: QuizAttemptRecord,
  analytics: QuizAnalyticsSummary
): Promise<string> {
  const logicalW = 1040;
  const topicsToShow =
    analytics.topicBreakdown.length > 0
      ? analytics.topicBreakdown.slice(0, 5)
      : analytics.subjectBreakdown.map((s) => ({
          topic: s.subject,
          subject: s.subject,
          accuracyPct: s.accuracyPct,
          correctCount: s.correctCount,
          totalQuestions: s.totalQuestions,
          band: s.band,
        }));

  const rowHeight = 36;
  const topicsBlockH = Math.max(1, topicsToShow.length) * rowHeight;
  const logicalH = 385 + topicsBlockH;
  const scale = 2; // Crisp 2x high-DPI export

  const canvas = document.createElement("canvas");
  canvas.width = logicalW * scale;
  canvas.height = logicalH * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable");
  }

  ctx.scale(scale, scale);

  // Outer warm paper background (#f8f7f5)
  ctx.fillStyle = "#f8f7f5";
  ctx.fillRect(0, 0, logicalW, logicalH);

  // Subtle top architectural accent rule
  ctx.fillStyle = "#3b5f94";
  ctx.fillRect(0, 0, logicalW, 6);

  // Main surface card
  const pad = 34;
  drawRoundedRect(ctx, pad, 28, logicalW - pad * 2, logicalH - 56, 16);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const innerX = pad + 32;
  const innerW = logicalW - (pad + 32) * 2;

  // Eyebrow + Mode Pill + Date
  ctx.font = "700 12px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#3b5f94";
  ctx.textBaseline = "middle";
  ctx.fillText("EXCELL · PERFORMANCE SCORECARD", innerX, 66);

  const modeLabel = record.config.mode === "exam" ? "EXAM MODE" : "PRACTICE MODE";
  ctx.font = "700 11px Inter, system-ui, sans-serif";
  const badgeW = ctx.measureText(modeLabel).width + 20;
  const badgeX = innerX + innerW - badgeW;
  drawRoundedRect(ctx, badgeX, 54, badgeW, 24, 999);
  ctx.fillStyle = record.config.mode === "exam" ? "#fef3c7" : "#d1fae5";
  ctx.fill();
  ctx.fillStyle = record.config.mode === "exam" ? "#92400e" : "#065f46";
  ctx.textAlign = "center";
  ctx.fillText(modeLabel, badgeX + badgeW / 2, 66.5);
  ctx.textAlign = "left";

  // Title & Subject Summary
  const titleText =
    record.config.title ||
    `${record.config.subjects.join(", ") || record.config.examType} (${record.config.level})`;
  ctx.font = "700 25px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#1e1e1e";
  ctx.fillText(truncateText(ctx, titleText, innerW), innerX, 102);

  const dateText = new Date(record.timestamp).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
  const subjectsLine =
    record.config.subjects.length > 0
      ? record.config.subjects.join(" · ")
      : record.config.examType;
  ctx.font = "500 13px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#575760";
  ctx.fillText(
    truncateText(ctx, `${subjectsLine}  |  Completed ${dateText}`, innerW),
    innerX,
    130
  );

  // KPI Trio Cards (Score, Accuracy, Time Taken)
  const kpiY = 156;
  const kpiGap = 16;
  const kpiW = (innerW - kpiGap * 2) / 3;
  const kpiH = 92;

  const kpis = [
    {
      label: "TOTAL SCORE",
      value: `${analytics.score} / ${analytics.maxScore}`,
      sub: `${analytics.percentage}% score · +${analytics.marksGained} / -${analytics.negativeMarksLost}`,
      accent: "#1e1e1e",
    },
    {
      label: "ACCURACY",
      value: `${analytics.accuracy}%`,
      sub: `${analytics.correctCount} correct of ${analytics.correctCount + analytics.incorrectCount} attempted`,
      accent: "#15803d",
    },
    {
      label: "TIME TAKEN",
      value: formatDuration(analytics.totalTimeSec),
      sub: `${analytics.avgTimePerQuestionSec}s avg per question`,
      accent: "#3b5f94",
    },
  ];

  kpis.forEach((kpi, idx) => {
    const kx = innerX + idx * (kpiW + kpiGap);
    drawRoundedRect(ctx, kx, kpiY, kpiW, kpiH, 12);
    ctx.fillStyle = "#f8f7f5";
    ctx.fill();
    ctx.strokeStyle = "#e4e4e7";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = "700 11px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#575760";
    ctx.fillText(kpi.label, kx + 16, kpiY + 24);

    ctx.font = "700 26px Inter, system-ui, sans-serif";
    ctx.fillStyle = kpi.accent;
    ctx.fillText(kpi.value, kx + 16, kpiY + 52);

    ctx.font = "500 11.5px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#52525b";
    ctx.fillText(truncateText(ctx, kpi.sub, kpiW - 32), kx + 16, kpiY + 75);
  });

  // Topic Breakdown Section
  const breakdownY = 272;
  ctx.font = "700 12px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#575760";
  ctx.fillText("TOPIC BREAKDOWN", innerX, breakdownY);

  // Overall stacked outcome bar
  const barX = innerX + 150;
  const barW = innerW - 150;
  const totalQ = Math.max(1, analytics.totalQuestions);
  const wCorrect = (analytics.correctCount / totalQ) * barW;
  const wIncorrect = (analytics.incorrectCount / totalQ) * barW;
  const wUnatt = Math.max(0, barW - wCorrect - wIncorrect);

  drawRoundedRect(ctx, barX, breakdownY - 5, barW, 10, 999);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#16a34a";
  ctx.fillRect(barX, breakdownY - 5, wCorrect, 10);
  ctx.fillStyle = "#e11d48";
  ctx.fillRect(barX + wCorrect, breakdownY - 5, wIncorrect, 10);
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(barX + wCorrect + wIncorrect, breakdownY - 5, wUnatt, 10);
  ctx.restore();

  // Per-topic horizontal bars
  let rowY = breakdownY + 26;
  topicsToShow.forEach((item) => {
    ctx.font = "600 13px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#1e1e1e";
    ctx.fillText(truncateText(ctx, item.topic, 260), innerX, rowY + 8);

    const trackX = innerX + 275;
    const trackW = innerW - 395;
    drawRoundedRect(ctx, trackX, rowY + 3, trackW, 10, 999);
    ctx.fillStyle = "#f1f0ee";
    ctx.fill();

    const fillW =
      item.accuracyPct > 0
        ? Math.max(8, (item.accuracyPct / 100) * trackW)
        : 0;
    if (fillW > 0) {
      drawRoundedRect(ctx, trackX, rowY + 3, fillW, 10, 999);
      ctx.fillStyle = bandColor(item.band);
      ctx.fill();
    }

    ctx.font = "600 12px Inter, system-ui, sans-serif";
    ctx.fillStyle = "#52525b";
    ctx.textAlign = "right";
    ctx.fillText(
      `${item.accuracyPct}% (${item.correctCount}/${item.totalQuestions})`,
      innerX + innerW,
      rowY + 8
    );
    ctx.textAlign = "left";
    rowY += rowHeight;
  });

  // Footer Divider & Subtle Site Attribution
  const footerY = logicalH - 54;
  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(innerX, footerY - 14);
  ctx.lineTo(innerX + innerW, footerY - 14);
  ctx.stroke();

  ctx.font = "600 12px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#3b5f94";
  ctx.fillText("excell.in", innerX, footerY + 2);

  ctx.font = "500 11.5px Inter, system-ui, sans-serif";
  ctx.fillStyle = "#575760";
  ctx.textAlign = "right";
  ctx.fillText(
    "Engineering Study Resources · Client-Side Scorecard",
    innerX + innerW,
    footerY + 2
  );

  // Trigger download
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `excell-result-card-${dateTag}.png`;

  const blob: Blob | null = await new Promise((resolve) => {
    canvas.toBlob((b) => resolve(b), "image/png");
  });

  const url = blob ? URL.createObjectURL(blob) : canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (blob) {
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  return filename;
}
