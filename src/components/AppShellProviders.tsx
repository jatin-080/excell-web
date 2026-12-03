"use client";

import { MotionConfig } from "framer-motion";
import type { ReactNode } from "react";
import { CommandSearchProvider } from "@/components/CommandSearch";

export default function AppShellProviders({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <MotionConfig reducedMotion="user">
      <CommandSearchProvider>{children}</CommandSearchProvider>
    </MotionConfig>
  );
}
