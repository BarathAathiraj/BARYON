"use client";

import { profile } from "@/data/profile";
import { SmallArrow } from "@/components/shared/Icons";
import { Wordmark } from "@/components/shared/Wordmark";
import { useMenu } from "@/lib/menu-context";
import { HeroControls } from "@/components/hero/HeroControls";

/** Minimal experimental header — lives inside the hero frame. */
export function Header() {
  const { setBaryonOpen } = useMenu();
  return (
    <header className="hero-header">
      <button
        type="button"
        className="brand"
        data-hero
        aria-haspopup="dialog"
        aria-label={`${profile.wordmark.primary} — why the name?`}
        title="Why BARYON?"
        onClick={() => setBaryonOpen(true)}
      >
        <Wordmark />
        <SmallArrow className="brand__arrow" />
        <span className="brand__desc">
          Portfolio of
          <strong>{profile.shortName}</strong>
        </span>
      </button>
      <HeroControls />
    </header>
  );
}
