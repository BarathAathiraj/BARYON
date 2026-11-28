import { forwardRef } from "react";

/** The rounded black viewport with its soft outer illumination. */
export const HeroFrame = forwardRef<HTMLDivElement, { children: React.ReactNode }>(
  function HeroFrame({ children }, ref) {
    return (
      <div ref={ref} className="hero-frame">
        {children}
      </div>
    );
  },
);
