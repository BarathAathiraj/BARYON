"use client";

import { lazy, Suspense, useEffect, useState } from "react";
import { MenuProvider } from "@/lib/menu-context";
import { SmoothScroll } from "./SmoothScroll";
import { NavigationOverlay } from "./NavigationOverlay";
import { FloatingMenu } from "./FloatingMenu";
import { Cursor } from "./Cursor";
import { WhyBaryon } from "@/components/sections/WhyBaryon";

// The companion is its own feature and its own bundle: fetched after the
// page is interactive so it never competes with the hero.
const CompanionRoot = lazy(() => import("@/features/companion/components/CompanionRoot"));

function Companion() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setShow(true), 1800);
    return () => window.clearTimeout(id);
  }, []);
  if (!show) return null;
  return (
    <Suspense fallback={null}>
      <CompanionRoot />
    </Suspense>
  );
}

/** Client-side shell: menu state, smooth scrolling, overlay, cursor. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MenuProvider>
      <SmoothScroll>{children}</SmoothScroll>
      <FloatingMenu />
      <NavigationOverlay />
      <WhyBaryon />
      <Companion />
      <Cursor />
    </MenuProvider>
  );
}
