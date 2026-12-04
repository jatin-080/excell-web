"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useMemo, useRef } from "react";

export interface ScrollRevealTextProps {
  statement?: string;
  eyebrow?: string;
  className?: string;
}

const DEFAULT_STATEMENT =
  "Built for depth, not clutter. Every formula, circuit visualizer, and timed mock calibrated for core engineering.";

interface RevealWordProps {
  word: string;
  range: [number, number];
  progress: MotionValue<number>;
  reducedMotion: boolean;
}

function RevealWord({
  word,
  range,
  progress,
  reducedMotion,
}: RevealWordProps) {
  const opacity = useTransform(progress, range, [0.2, 1]);

  if (reducedMotion) {
    return (
      <span className="text-[var(--color-text-primary)]">{word}</span>
    );
  }

  return (
    <motion.span
      data-reveal-word="true"
      style={{ opacity }}
      className="text-[var(--color-text-primary)] will-change-[opacity]"
    >
      {word}
    </motion.span>
  );
}

export default function ScrollRevealText({
  statement = DEFAULT_STATEMENT,
  eyebrow = "Editorial Standard",
  className = "",
}: ScrollRevealTextProps) {
  const shouldReduce = useReducedMotion();
  const containerRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.85", "end 0.45"],
  });

  const words = useMemo(
    () => statement.trim().split(/\s+/).filter(Boolean),
    [statement]
  );

  const total = words.length;
  const wordWindow = total > 0 ? Math.max(0.18, 1.8 / total) : 0.2;

  return (
    <section
      ref={containerRef}
      aria-label="Platform philosophy"
      data-scroll-reveal-band="true"
      className={`border-b border-[var(--color-border)] bg-[var(--color-bg-surface)] py-12 sm:py-16 lg:py-20 ${className}`.trim()}
    >
      <div className="mx-auto w-full max-w-[1800px] px-4 sm:px-6 lg:px-10 xl:px-12">
        <div className="max-w-4xl">
          <p className="mt-0 mb-3 text-[0.68rem] font-semibold tracking-widest text-[var(--color-accent)] uppercase">
            {eyebrow}
          </p>
          <p className="m-0 text-[clamp(1.35rem,2.9vw,2.2rem)] leading-[1.35] font-semibold tracking-tight text-[var(--color-text-primary)]">
            {words.map((word, idx) => {
              const start = total > 0 ? (idx / total) * (1 - wordWindow) : 0;
              const end = Math.min(1, start + wordWindow);
              return (
                <span key={`${word}-${idx}`}>
                  <RevealWord
                    word={word}
                    range={[start, end]}
                    progress={scrollYProgress}
                    reducedMotion={Boolean(shouldReduce)}
                  />
                  {idx < total - 1 ? " " : ""}
                </span>
              );
            })}
          </p>
        </div>
      </div>
    </section>
  );
}
