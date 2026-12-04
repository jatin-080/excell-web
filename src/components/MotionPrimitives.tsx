"use client";

import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
  type HTMLMotionProps,
  type Transition,
  type Variants,
} from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";

/**
 * Executive-grade physics constants:
 * smooth deceleration ease + tight damped spring (strictly GPU-composited).
 */
export const EXEC_EASE = [0.22, 1, 0.36, 1] as const;

export const EXEC_SPRING: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 30,
  mass: 1,
};

export const EXEC_VIEWPORT = {
  once: true,
  amount: 0.1,
} as const;

const STAGGER_CONTAINER_VARIANTS: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.055,
      delayChildren: 0.03,
    },
  },
};

const STAGGER_ITEM_VARIANTS: Variants = {
  hidden: {
    opacity: 0,
    y: 12,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.36,
      ease: EXEC_EASE,
    },
  },
};

export interface FadeInUpProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  delay?: number;
  duration?: number;
  distance?: number;
  immediate?: boolean;
}

export function FadeInUp({
  children,
  delay = 0,
  duration = 0.4,
  distance = 14,
  immediate = false,
  className = "",
  ...rest
}: FadeInUpProps) {
  const shouldReduce = useReducedMotion();

  if (shouldReduce) {
    return (
      <div className={className} {...(rest as Record<string, unknown>)}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: distance }}
      {...(immediate
        ? { animate: { opacity: 1, y: 0 } }
        : {
            whileInView: { opacity: 1, y: 0 },
            viewport: EXEC_VIEWPORT,
          })}
      transition={{ duration, delay, ease: EXEC_EASE }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerContainerProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  immediate?: boolean;
  staggerDelay?: number;
}

export function StaggerContainer({
  children,
  immediate = false,
  staggerDelay = 0.055,
  className = "",
  ...rest
}: StaggerContainerProps) {
  const shouldReduce = useReducedMotion();

  if (shouldReduce) {
    return (
      <div className={className} {...(rest as Record<string, unknown>)}>
        {children}
      </div>
    );
  }

  const variants: Variants =
    staggerDelay === 0.055
      ? STAGGER_CONTAINER_VARIANTS
      : {
          hidden: {},
          visible: {
            transition: {
              staggerChildren: staggerDelay,
              delayChildren: 0.03,
            },
          },
        };

  return (
    <motion.div
      variants={variants}
      initial="hidden"
      {...(immediate
        ? { animate: "visible" }
        : {
            whileInView: "visible",
            viewport: EXEC_VIEWPORT,
          })}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerItemProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
}

export function StaggerItem({
  children,
  className = "",
  ...rest
}: StaggerItemProps) {
  const shouldReduce = useReducedMotion();

  if (shouldReduce) {
    return (
      <div className={className} {...(rest as Record<string, unknown>)}>
        {children}
      </div>
    );
  }

  return (
    <motion.div variants={STAGGER_ITEM_VARIANTS} className={className} {...rest}>
      {children}
    </motion.div>
  );
}

export interface AnimatedNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  animateFromZero?: boolean;
  className?: string;
}

function formatNumberDisplay(
  value: number,
  decimals: number,
  prefix: string,
  suffix: string
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const formatted =
    decimals > 0
      ? safe.toFixed(decimals)
      : Math.round(safe).toLocaleString("en-IN");
  return `${prefix}${formatted}${suffix}`;
}

export function AnimatedNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 0.8,
  animateFromZero = true,
  className = "",
}: AnimatedNumberProps) {
  const shouldReduce = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const previousValueRef = useRef<number | null>(null);
  const isInView = useInView(spanRef, { once: true, amount: 0.2 });

  useEffect(() => {
    const node = spanRef.current;
    if (!node || !isInView) return;

    const startValue =
      previousValueRef.current === null
        ? animateFromZero
          ? 0
          : value
        : previousValueRef.current;
    previousValueRef.current = value;

    if (shouldReduce || startValue === value) {
      node.textContent = formatNumberDisplay(value, decimals, prefix, suffix);
      return;
    }

    const durationMs = Math.max(180, duration * 1000);
    let startTimestamp: number | null = null;
    let rafId = 0;

    node.textContent = formatNumberDisplay(startValue, decimals, prefix, suffix);

    const tick = (timestamp: number) => {
      if (startTimestamp === null) {
        startTimestamp = timestamp;
      }
      const elapsed = timestamp - startTimestamp;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out timing
      const eased = 1 - Math.pow(1 - progress, 3);
      const latest = startValue + (value - startValue) * eased;

      if (spanRef.current) {
        spanRef.current.textContent = formatNumberDisplay(
          latest,
          decimals,
          prefix,
          suffix
        );
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else if (spanRef.current) {
        spanRef.current.textContent = formatNumberDisplay(
          value,
          decimals,
          prefix,
          suffix
        );
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [
    isInView,
    value,
    decimals,
    prefix,
    suffix,
    duration,
    animateFromZero,
    shouldReduce,
  ]);

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`.trim()}>
      {formatNumberDisplay(value, decimals, prefix, suffix)}
    </span>
  );
}

export interface MaskedHeadingProps {
  children: ReactNode;
  id?: string;
  as?: "h1" | "h2" | "h3";
  delay?: number;
  className?: string;
}

const MASKED_HEADING_VARIANTS: Variants = {
  hidden: {
    y: "100%",
    opacity: 0.01,
  },
  visible: {
    y: "0%",
    opacity: 1,
  },
};

export function MaskedHeading({
  children,
  id,
  as = "h2",
  delay = 0,
  className = "",
}: MaskedHeadingProps) {
  const shouldReduce = useReducedMotion();
  const HeadingTag = as;

  if (shouldReduce) {
    return (
      <HeadingTag id={id} className={className}>
        {children}
      </HeadingTag>
    );
  }

  return (
    <HeadingTag id={id} className={className}>
      <motion.span
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
        className="-my-[0.06em] block overflow-hidden py-[0.06em]"
      >
        <motion.span
          variants={MASKED_HEADING_VARIANTS}
          transition={{ duration: 0.52, delay, ease: EXEC_EASE }}
          className="block will-change-transform"
        >
          {children}
        </motion.span>
      </motion.span>
    </HeadingTag>
  );
}

export interface ScrollParallaxProps {
  children: ReactNode;
  range?: [number, number];
  className?: string;
}

export function ScrollParallax({
  children,
  range = [10, -10],
  className = "",
}: ScrollParallaxProps) {
  const shouldReduce = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], range);

  return (
    <div ref={containerRef} className={className}>
      {shouldReduce ? (
        children
      ) : (
        <motion.div style={{ y }} className="will-change-transform">
          {children}
        </motion.div>
      )}
    </div>
  );
}

export interface TactileCardProps extends HTMLMotionProps<"div"> {
  children: ReactNode;
  disabled?: boolean;
  sheen?: boolean;
}

export function TactileCard({
  children,
  disabled = false,
  sheen = true,
  className = "",
  onPointerMove,
  ...rest
}: TactileCardProps) {
  const shouldReduce = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    onPointerMove?.(event);
    if (shouldReduce || disabled || !sheen || event.pointerType !== "mouse") {
      return;
    }
    const clientX = event.clientX;
    const clientY = event.clientY;
    if (rafRef.current) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      const el = cardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--sheen-x", `${clientX - rect.left}px`);
      el.style.setProperty("--sheen-y", `${clientY - rect.top}px`);
    });
  }

  return (
    <motion.div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      whileHover={shouldReduce || disabled ? undefined : { y: -3 }}
      whileTap={shouldReduce || disabled ? undefined : { scale: 0.985 }}
      transition={EXEC_SPRING}
      className={`rounded-[var(--radius-lg)] ${
        sheen && !disabled ? "sheen-surface" : ""
      } ${className}`.trim()}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
