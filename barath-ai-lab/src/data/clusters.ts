/**
 * Luminous regions inside the particle sphere.
 * Labelled clusters are clickable and navigate to `target` (a section or
 * project anchor id). Positions are in sphere-local units (radius = 1).
 */
export type ClusterShape = "ring" | "filament" | "wisp";

export type ClusterDef = {
  id: string;
  label?: string;
  target?: string;
  center: [number, number, number];
  axis: [number, number, number];
  shape: ClusterShape;
  radius: number;
  count: number;
  seed: number;
};

export const clusters: ClusterDef[] = [
  { id: "llm", label: "LLM Engineering", target: "project-02", center: [-0.52, 0.44, 0.42], axis: [0.3, 0.2, 0.93], shape: "filament", radius: 0.2, count: 1300, seed: 11 },
  { id: "agents", label: "Agentic AI", target: "project-03", center: [0.06, 0.3, 0.72], axis: [0.1, -0.2, 0.97], shape: "ring", radius: 0.045, count: 900, seed: 23 },
  { id: "rag", label: "RAG Systems", target: "project-01", center: [0.28, 0.5, 0.36], axis: [-0.25, 0.1, 0.96], shape: "ring", radius: 0.05, count: 700, seed: 37 },
  { id: "ml", label: "Machine Learning", target: "experience", center: [0.0, 0.05, 0.55], axis: [0.5, 0.4, 0.76], shape: "filament", radius: 0.24, count: 1200, seed: 41 },
  { id: "mlops", label: "MLOps", target: "project-04", center: [-0.2, -0.22, 0.6], axis: [0.55, 0.15, 0.82], shape: "ring", radius: 0.075, count: 800, seed: 53 },
  { id: "cloud", label: "Cloud AI", target: "expertise", center: [0.18, -0.16, 0.38], axis: [-0.3, 0.5, 0.81], shape: "wisp", radius: 0.16, count: 1000, seed: 67 },
  { id: "drift-a", center: [-0.62, 0.12, -0.2], axis: [0.2, 0.9, 0.38], shape: "wisp", radius: 0.2, count: 700, seed: 71 },
  { id: "drift-b", center: [0.1, -0.52, 0.2], axis: [0.7, 0.1, 0.7], shape: "wisp", radius: 0.2, count: 700, seed: 89 },
];

export const MAX_CLUSTERS = 8;
