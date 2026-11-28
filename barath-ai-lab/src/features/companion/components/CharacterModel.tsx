"use client";

import { Component, Suspense, type ReactNode } from "react";
import { assetConfig } from "../config/assetConfig";
import { GltfCharacter } from "./GltfCharacter";
import { GltfVehicle } from "./GltfVehicle";
import { ProceduralCharacter } from "./ProceduralCharacter";
import { ProceduralVehicle } from "./ProceduralVehicle";

/**
 * Asset abstraction: the rest of the companion renders <CharacterModel/>
 * and <VehicleModel/> and never needs to know whether a GLB or the
 * procedural prototype is behind them. A GLB that fails to load falls
 * back to the prototype instead of leaving an empty stage.
 */
class AssetBoundary extends Component<{ label: string; fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error(`[companion] could not load the ${this.props.label} model — using the prototype.`, error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export function CharacterModel({ reduced }: { reduced: boolean }) {
  const url = assetConfig.character.url;
  const prototype = <ProceduralCharacter reduced={reduced} />;
  if (!url) return prototype;
  return (
    <AssetBoundary label="character" fallback={prototype}>
      <Suspense fallback={null}>
        <GltfCharacter url={url} reduced={reduced} />
      </Suspense>
    </AssetBoundary>
  );
}

export function VehicleModel({ reduced, lowPower }: { reduced: boolean; lowPower: boolean }) {
  const url = assetConfig.vehicle.url;
  const prototype = <ProceduralVehicle reduced={reduced} lowPower={lowPower} />;
  if (!url) return prototype;
  return (
    <AssetBoundary label="vehicle" fallback={prototype}>
      <Suspense fallback={null}>
        <GltfVehicle url={url} />
      </Suspense>
    </AssetBoundary>
  );
}
