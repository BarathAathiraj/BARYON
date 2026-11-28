"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mulberry32 } from "@/lib/random";

/**
 * Experiment 01 — Vector search, by hand.
 *
 * A small synthetic 2-D "embedding space": terms are scattered around
 * topic centroids. Move the query vector and the k nearest neighbours are
 * recomputed live, under either Euclidean distance or cosine similarity.
 * The positions are synthetic (not from a real model); the search is real.
 */

type Metric = "euclidean" | "cosine";
type Point = { x: number; y: number; term: string; topic: string };

const TOPICS: { name: string; c: [number, number]; terms: string[] }[] = [
  { name: "Agents", c: [-0.58, 0.5], terms: ["tool calling", "planning", "state graph", "human-in-the-loop", "memory", "routing", "reflection", "multi-agent", "checkpointing"] },
  { name: "Retrieval", c: [0.5, 0.56], terms: ["chunking", "hybrid search", "re-ranking", "BM25", "vector index", "embeddings", "context window", "citations", "query rewriting"] },
  { name: "LLMs", c: [-0.05, 0.1], terms: ["prompting", "structured output", "fine-tuning", "tokenization", "sampling", "function schema", "guardrails", "streaming"] },
  { name: "Evaluation", c: [0.62, -0.38], terms: ["groundedness", "golden set", "regression suite", "LLM-as-judge", "precision@k", "latency budget", "A/B test", "drift"] },
  { name: "MLOps", c: [-0.56, -0.5], terms: ["containers", "CI/CD", "model registry", "monitoring", "autoscaling", "feature store", "tracing", "rollbacks"] },
  { name: "Classical ML", c: [0.04, -0.68], terms: ["gradient boosting", "cross-validation", "regularization", "feature scaling", "clustering", "PCA", "calibration"] },
];

function buildPoints(): Point[] {
  const rnd = mulberry32(2026);
  const g = () => Math.sqrt(-2 * Math.log(Math.max(rnd(), 1e-6))) * Math.cos(2 * Math.PI * rnd());
  const pts: Point[] = [];
  for (const t of TOPICS) {
    for (const term of t.terms) {
      pts.push({
        x: Math.max(-0.95, Math.min(0.95, t.c[0] + g() * 0.16)),
        y: Math.max(-0.95, Math.min(0.95, t.c[1] + g() * 0.15)),
        term,
        topic: t.name,
      });
    }
  }
  return pts;
}

function search(points: Point[], q: { x: number; y: number }, k: number, metric: Metric) {
  const qn = Math.hypot(q.x, q.y) || 1e-6;
  return points
    .map((p, i) => {
      const dist = Math.hypot(p.x - q.x, p.y - q.y);
      const cos = (p.x * q.x + p.y * q.y) / ((Math.hypot(p.x, p.y) || 1e-6) * qn);
      return { i, p, dist, cos };
    })
    .sort((a, b) => (metric === "euclidean" ? a.dist - b.dist : b.cos - a.cos))
    .slice(0, k);
}

export function EmbeddingSpace() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const points = useMemo(buildPoints, []);
  const [query, setQuery] = useState({ x: 0.22, y: 0.36 });
  const [k, setK] = useState(5);
  const [metric, setMetric] = useState<Metric>("euclidean");
  const pressed = useRef(false);

  const results = useMemo(() => search(points, query, k, metric), [points, query, k, metric]);

  const draw = useCallback(() => {
    const cv = canvas.current;
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const pad = 28;
    const sx = (x: number) => pad + ((x + 1) / 2) * (w - pad * 2);
    const sy = (y: number) => pad + ((1 - y) / 2) * (h - pad * 2);

    // grid + axes
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.beginPath();
    for (let i = -4; i <= 4; i++) {
      const gx = Math.round(sx(i / 4)) + 0.5, gy = Math.round(sy(i / 4)) + 0.5;
      ctx.moveTo(gx, pad); ctx.lineTo(gx, h - pad);
      ctx.moveTo(pad, gy); ctx.lineTo(w - pad, gy);
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(Math.round(sx(0)) + 0.5, pad); ctx.lineTo(Math.round(sx(0)) + 0.5, h - pad);
    ctx.moveTo(pad, Math.round(sy(0)) + 0.5); ctx.lineTo(w - pad, Math.round(sy(0)) + 0.5);
    ctx.stroke();

    const qx = sx(query.x), qy = sy(query.y);
    const hit = new Set(results.map((r) => r.i));

    // metric geometry
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    if (metric === "euclidean") {
      const last = results[results.length - 1];
      if (last) {
        const rx = (last.dist / 2) * (w - pad * 2), ry = (last.dist / 2) * (h - pad * 2);
        ctx.ellipse(qx, qy, rx, ry, 0, 0, Math.PI * 2);
      }
    } else {
      const ang = Math.atan2(qy - sy(0), qx - sx(0));
      ctx.moveTo(sx(0), sy(0));
      ctx.lineTo(sx(0) + Math.cos(ang) * (w + h), sy(0) + Math.sin(ang) * (w + h));
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // links to neighbours
    ctx.strokeStyle = "rgba(26,167,255,0.8)";
    ctx.beginPath();
    for (const r of results) {
      if (metric === "cosine") { ctx.moveTo(sx(0), sy(0)); ctx.lineTo(sx(r.p.x), sy(r.p.y)); }
      else { ctx.moveTo(qx, qy); ctx.lineTo(sx(r.p.x), sy(r.p.y)); }
    }
    ctx.stroke();

    // points
    ctx.font = "10px 'Roboto Mono', ui-monospace, monospace";
    ctx.textBaseline = "middle";
    points.forEach((p, i) => {
      const x = sx(p.x), y = sy(p.y), on = hit.has(i);
      ctx.fillStyle = on ? "#fff" : "rgba(255,255,255,0.3)";
      ctx.beginPath();
      ctx.arc(x, y, on ? 2.6 : 1.6, 0, Math.PI * 2);
      ctx.fill();
      if (on) {
        ctx.strokeStyle = "#1aa7ff";
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.stroke();
        const label = p.term.toUpperCase();
        const tw = ctx.measureText(label).width;
        const lx = x + 13 + tw > w - 6 ? x - 13 - tw : x + 13;
        ctx.fillStyle = "rgba(0,0,0,0.8)";
        ctx.fillRect(lx - 3, y - 8, tw + 6, 16);
        ctx.fillStyle = "#fff";
        ctx.fillText(label, lx, y + 0.5);
      }
    });

    // topic captions
    ctx.fillStyle = "rgba(255,255,255,0.34)";
    ctx.textAlign = "center";
    for (const t of TOPICS) ctx.fillText(t.name.toUpperCase(), sx(t.c[0]), sy(t.c[1] + 0.3));
    ctx.textAlign = "left";

    // query vector
    ctx.strokeStyle = "#ff2b4e";
    ctx.beginPath();
    ctx.arc(qx, qy, 11, 0, Math.PI * 2);
    ctx.moveTo(qx - 17, qy); ctx.lineTo(qx - 5, qy);
    ctx.moveTo(qx + 5, qy); ctx.lineTo(qx + 17, qy);
    ctx.moveTo(qx, qy - 17); ctx.lineTo(qx, qy - 5);
    ctx.moveTo(qx, qy + 5); ctx.lineTo(qx, qy + 17);
    ctx.stroke();
    ctx.fillStyle = "#ff2b4e";
    ctx.fillText("QUERY", qx + 20, qy - 16);
  }, [points, query, results, metric]);

  useEffect(() => {
    draw();
    const cv = canvas.current;
    if (!cv) return;
    const ro = new ResizeObserver(draw);
    ro.observe(cv);
    document.fonts?.ready.then(draw).catch(() => {});
    return () => ro.disconnect();
  }, [draw]);

  const place = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const pad = 28;
    const x = ((e.clientX - r.left - pad) / (r.width - pad * 2)) * 2 - 1;
    const y = 1 - ((e.clientY - r.top - pad) / (r.height - pad * 2)) * 2;
    setQuery({ x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.04;
    const d: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step],
    };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    setQuery((q) => ({ x: Math.max(-1, Math.min(1, q.x + m[0])), y: Math.max(-1, Math.min(1, q.y + m[1])) }));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
      <div className="lg:col-span-8">
        <canvas
          ref={canvas}
          className="lab-canvas"
          tabIndex={0}
          role="application"
          aria-label="Embedding space. Use the arrow keys to move the query vector; results update in the list."
          onKeyDown={onKeyDown}
          onPointerDown={(e) => { pressed.current = true; place(e); }}
          onPointerMove={(e) => { if (pressed.current || e.pointerType === "mouse") place(e); }}
          onPointerUp={() => (pressed.current = false)}
          onPointerLeave={() => (pressed.current = false)}
          onPointerCancel={() => (pressed.current = false)}
        />
        <p className="label mt-4 leading-[1.8]">
          Move the pointer (or tap, or use arrow keys) to reposition the query · synthetic 2-D embeddings · {points.length} vectors
        </p>
      </div>

      <div className="lg:col-span-4">
        <fieldset className="m-0 border-0 p-0">
          <legend className="label mb-3 p-0">Similarity metric</legend>
          <div className="flex">
            {(["euclidean", "cosine"] as Metric[]).map((m) => (
              <button key={m} type="button" className="seg flex-1" aria-pressed={metric === m} onClick={() => setMetric(m)}>
                {m}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-7">
          <label htmlFor="lab-k" className="label flex justify-between">
            <span>Top-k</span>
            <span className="text-ink">{String(k).padStart(2, "0")}</span>
          </label>
          <input id="lab-k" className="range mt-2" type="range" min={1} max={12} value={k} onChange={(e) => setK(Number(e.target.value))} />
        </div>

        <div className="mt-6">
          <p className="label mb-3">Jump query to topic</p>
          <div className="flex flex-wrap gap-2">
            {TOPICS.map((t) => (
              <button key={t.name} type="button" className="seg" onClick={() => setQuery({ x: t.c[0] + 0.05, y: t.c[1] - 0.04 })}>
                {t.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8" aria-live="polite">
          <p className="label mb-2 flex justify-between">
            <span>Nearest neighbours</span>
            <span>{metric === "euclidean" ? "distance" : "cos θ"}</span>
          </p>
          <ol className="m-0 list-none border-t border-line-strong p-0">
            {results.map((r, i) => (
              <li key={r.i} className="flex items-baseline gap-3 border-b border-line py-2.5 font-mono text-[12px]">
                <span className="text-faint">{String(i + 1).padStart(2, "0")}</span>
                <span className="flex-1 text-ink">{r.p.term}</span>
                <span className="hidden text-mute sm:inline">{r.p.topic}</span>
                <span className="w-12 text-right text-ink">{(metric === "euclidean" ? r.dist : r.cos).toFixed(3)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
