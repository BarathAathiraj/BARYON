import { SectionHeading } from "@/components/shared/SectionHeading";
import { EmbeddingSpace } from "@/components/experiments/EmbeddingSpace";

/** Ideas queued for the lab — listed as text, not as fake demos. */
const queued = ["Agent workflow visualisation", "Neural particle simulation", "Generative system studies"];

export function Experiments() {
  return (
    <section id="lab" className="section" aria-labelledby="lab-title">
      <SectionHeading
        index="04"
        label="AI Lab — Experiments"
        aside="Live · interactive"
        id="lab-title"
        title={<>Research &amp; experimentation.</>}
      />
      <div className="mb-10 grid gap-6 md:grid-cols-12" data-reveal>
        <p className="label md:col-span-3">Experiment 01</p>
        <div className="md:col-span-7">
          <h3 className="display m-0 text-[clamp(24px,2.6vw,36px)] text-ink">Vector search, by hand.</h3>
          <p className="mt-4 max-w-[60ch] text-[15px] leading-[1.75] text-soft">
            Retrieval starts with a simple question: which stored vectors sit closest to the query? Move the query
            through this embedding space and watch the top-k neighbours change — then switch the metric to see why
            distance and direction are not the same thing.
          </p>
        </div>
      </div>
      <div data-reveal>
        <EmbeddingSpace />
      </div>
      <div className="mt-16 flex flex-wrap items-baseline gap-x-8 gap-y-3 border-t border-line pt-6" data-reveal>
        <p className="label m-0">In the queue</p>
        {queued.map((q) => (
          <p key={q} className="m-0 font-mono text-[12px] text-mute">— {q}</p>
        ))}
      </div>
    </section>
  );
}
