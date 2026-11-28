"use client";

import { useEffect, useState } from "react";
import { useMenu } from "@/lib/menu-context";
import { PlusIcon } from "@/components/shared/Icons";

/** The plus control, re-offered once the hero has scrolled out of view. */
export function FloatingMenu() {
  const { open, toggle } = useMenu();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("home");
    if (!hero) return;
    const io = new IntersectionObserver(([entry]) => setShow(entry.intersectionRatio < 0.35), {
      threshold: [0, 0.35, 1],
    });
    io.observe(hero);
    return () => io.disconnect();
  }, []);

  return (
    <button
      type="button"
      className="plus-btn floating-menu"
      data-show={show && !open}
      data-open={open}
      aria-label="Open navigation"
      aria-expanded={open}
      aria-controls="site-navigation"
      tabIndex={show && !open ? 0 : -1}
      onClick={toggle}
    >
      <PlusIcon />
    </button>
  );
}
