"use client";

import { MenuProvider } from "@/lib/menu-context";
import { SmoothScroll } from "./SmoothScroll";
import { NavigationOverlay } from "./NavigationOverlay";
import { FloatingMenu } from "./FloatingMenu";
import { Cursor } from "./Cursor";
import { WhyBaryon } from "@/components/sections/WhyBaryon";

/** Client-side shell: menu state, smooth scrolling, overlay, cursor. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MenuProvider>
      <SmoothScroll>{children}</SmoothScroll>
      <FloatingMenu />
      <NavigationOverlay />
      <WhyBaryon />
      <Cursor />
    </MenuProvider>
  );
}
