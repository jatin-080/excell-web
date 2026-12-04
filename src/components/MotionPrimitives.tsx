"use client";

import {
  animate,
  motion,
  useReducedMotion,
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
  amount: 0.15,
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
  duration = 0.65,
  animateFromZero = true,
  className = "",
}: AnimatedNumberProps) {
  const shouldReduce = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const previousValueRef = useRef<number | null>(null);

  useEffect(() => {
    const node = spanRef.current;
    if (!node) return;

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

    const controls = animate(startValue, value, {
      duration,
      ease: EXEC_EASE,
      onUpdate: (latest) => {
        if (spanRef.current) {
          spanRef.current.textContent = formatNumberDisplay(
            latest,
            decimals,
            prefix,
            suffix
          );
        }
      },
      onComplete: () => {
        if (spanRef.current) {
          spanRef.current.textContent = formatNumberDisplay(
            value,
            decimals,
            prefix,
            suffix
          );
        }
      },
    });

    return () => {
      controls.stop();
    };
  }, [value, decimals, prefix, suffix, duration, animateFromZero, shouldReduce]);

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`.trim()}>
      {formatNumberDisplay(value, decimals, prefix, suffix)}
    </span>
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
      whileHover={shouldReduce || disabled ? undefined : { y: -2 }}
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
