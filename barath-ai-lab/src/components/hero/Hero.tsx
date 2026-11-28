"use client";

import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { clusters } from "@/data/clusters";
import { profile } from "@/data/profile";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { EASE, gsap, registerGsap } from "@/lib/animation";
import { sceneState } from "@/lib/scene-state";
import { isWebGLAvailable } from "@/lib/device";
import { Header } from "@/components/layout/Header";
import { HeroFrame } from "./HeroFrame";
import { HeroTypography } from "./HeroTypography";
import { ScrollIndicator } from "./ScrollIndicator";
import { SphereFallback } from "./SphereFallback";

// The WebGL bundle is split out and only fetched in the browser.
const ParticleUniverse = lazy(() => import("@/components/three/ParticleUniverse"));

class WebGLBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<"pending" | "webgl" | "fallback">("pending");
  const [running, setRunning] = useState(true);

  useEffect(() => {
    setMode(isWebGLAvailable() ? "webgl" : "fallback");
  }, []);

  // Render only while the hero is on screen and the tab is visible.
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    let inView = true;
    const update = () => setRunning(inView && !document.hidden);
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    }, { threshold: 0.02 });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  // Opening sequence: frame → particles → typography. Never blocks input.
  useEffect(() => {
    registerGsap();
    if (reduced) {
      sceneState.reveal = 1;
      return;
    }
    sceneState.reveal = 0;
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: EASE.out } })
        .to(".hero-frame", { opacity: 1, duration: 1.3, ease: "power2.out" }, 0.2)
        .to(sceneState, { reveal: 1, duration: 2.8, ease: "power2.out" }, 0.6)
        .fromTo("[data-hero]", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 1.3, stagger: 0.08 }, 1.5);
    }, section);
    return () => ctx.revert();
  }, [reduced]);

  const { meta } = profile.hero;
  const fallback = <SphereFallback />;

  return (
    <section id="home" ref={section} className="hero" data-fullscreen={profile.hero.fullscreen} aria-label="Introduction">
      <h1 className="sr-only">
        {profile.name} — {profile.role}. {profile.about.heading}
      </h1>
      <div className="hero-stage">
      <HeroFrame ref={frame}>
        <div className="hero-canvas">
          {mode === "webgl" && (
            <WebGLBoundary fallback={fallback}>
              <Suspense fallback={null}>
                <ParticleUniverse eventSource={frame} running={running} reducedMotion={reduced} />
              </Suspense>
            </WebGLBoundary>
          )}
          {mode === "fallback" && fallback}
        </div>

        <Header />
        <HeroTypography />
        <ScrollIndicator />

        <p className="hero-meta hero-meta--left" data-hero>
          {meta[0]}
          <br />
          {meta[1]}
        </p>
        {profile.hero.metaRight.length > 0 && (
          <p className="hero-meta hero-meta--right" data-hero>
            {profile.hero.metaRight.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </p>
        )}

        {/* Keyboard / screen-reader route to what the clickable clusters reveal */}
        <nav aria-label="Expertise shortcuts" className="sr-only">
          <ul>
            {clusters.filter((c) => c.label && c.target).map((c) => (
              <li key={c.id}>
                <a href={`#${c.target}`}>{c.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      </HeroFrame>
      </div>
    </section>
  );
}
