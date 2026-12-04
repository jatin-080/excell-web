"use client";

import { MotionConfig } from "framer-motion";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CommandSearchProvider } from "@/components/CommandSearch";
import { KeyboardShortcutsProvider } from "@/components/KeyboardShortcutsModal";

interface NavbarHostContextValue {
  isHosted: boolean;
  isExamHidden: boolean;
  acquireExamHide: () => () => void;
}

const NavbarHostContext = createContext<NavbarHostContextValue>({
  isHosted: false,
  isExamHidden: false,
  acquireExamHide: () => () => {},
});

export function useNavbarHost(): NavbarHostContextValue {
  return useContext(NavbarHostContext);
}

export function useHideGlobalNavbar(active = true): void {
  const { acquireExamHide } = useContext(NavbarHostContext);

  useLayoutEffect(() => {
    if (!active) return;
    return acquireExamHide();
  }, [active, acquireExamHide]);
}

export default function AppShellProviders({
  children,
}: {
  children: ReactNode;
}) {
  const [examHideCount, setExamHideCount] = useState(0);

  const acquireExamHide = useCallback(() => {
    setExamHideCount((count) => count + 1);
    return () => {
      setExamHideCount((count) => Math.max(0, count - 1));
    };
  }, []);

  const navbarHostValue = useMemo<NavbarHostContextValue>(
    () => ({
      isHosted: true,
      isExamHidden: examHideCount > 0,
      acquireExamHide,
    }),
    [examHideCount, acquireExamHide]
  );

  return (
    <MotionConfig reducedMotion="user">
      <NavbarHostContext.Provider value={navbarHostValue}>
        <CommandSearchProvider>
          <KeyboardShortcutsProvider>{children}</KeyboardShortcutsProvider>
        </CommandSearchProvider>
      </NavbarHostContext.Provider>
    </MotionConfig>
  );
}
