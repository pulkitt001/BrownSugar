"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";

type NavigationLoadingContextValue = {
  isLoading: boolean;
  startLoading: () => void;
  stopLoading: () => void;
};

const NavigationLoadingContext = createContext<NavigationLoadingContextValue | undefined>(undefined);

function isInternalNavigationLink(anchor: HTMLAnchorElement, currentUrl: URL): boolean {
  if (anchor.target && anchor.target !== "_self") return false;
  if (anchor.hasAttribute("download")) return false;
  if (anchor.dataset.noLoading === "true") return false;

  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return false;
  }

  try {
    const next = new URL(anchor.href, currentUrl.origin);
    if (next.origin !== currentUrl.origin) return false;
    // Same page hash-only
    if (next.pathname === currentUrl.pathname && next.search === currentUrl.search) return false;
    return true;
  } catch {
    return false;
  }
}

export function NavigationLoadingProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const safetyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const routeKey = `${pathname}?${searchParams?.toString() || ""}`;
  const prevRouteKey = useRef(routeKey);

  const clearTimers = useCallback(() => {
    if (safetyTimer.current) {
      clearTimeout(safetyTimer.current);
      safetyTimer.current = null;
    }
    if (tickTimer.current) {
      clearInterval(tickTimer.current);
      tickTimer.current = null;
    }
  }, []);

  const stopLoading = useCallback(() => {
    clearTimers();
    setProgress(100);
    // Brief complete animation then hide
    window.setTimeout(() => {
      setIsLoading(false);
      setProgress(0);
    }, 200);
  }, [clearTimers]);

  const startLoading = useCallback(() => {
    clearTimers();
    setIsLoading(true);
    setProgress(12);

    tickTimer.current = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return prev;
        if (prev < 40) return prev + 8;
        if (prev < 70) return prev + 4;
        return prev + 1.5;
      });
    }, 280);

    // Never leave the spinner forever
    safetyTimer.current = setTimeout(() => {
      stopLoading();
    }, 10000);
  }, [clearTimers, stopLoading]);

  // Hide loader when the route actually changes
  useEffect(() => {
    if (prevRouteKey.current !== routeKey) {
      prevRouteKey.current = routeKey;
      if (isLoading) stopLoading();
    }
  }, [routeKey, isLoading, stopLoading]);

  // Capture clicks on Next.js Link / anchors
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a") as HTMLAnchorElement | null;
      if (!anchor) return;

      if (!isInternalNavigationLink(anchor, new URL(window.location.href))) return;

      startLoading();
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [startLoading]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const value = useMemo(
    () => ({ isLoading, startLoading, stopLoading }),
    [isLoading, startLoading, stopLoading]
  );

  return (
    <NavigationLoadingContext.Provider value={value}>
      {children}

      {/* Top progress bar only — avoids double spinner with route loading.tsx */}
      <div
        className={`pointer-events-none fixed left-0 top-0 z-[400] h-[3px] w-full transition-opacity duration-200 ${
          isLoading ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden={!isLoading}
      >
        <div
          className="h-full bg-black transition-[width] duration-200 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </NavigationLoadingContext.Provider>
  );
}

export function useNavigationLoading() {
  const ctx = useContext(NavigationLoadingContext);
  if (!ctx) {
    return {
      isLoading: false,
      startLoading: () => {},
      stopLoading: () => {},
    };
  }
  return ctx;
}
