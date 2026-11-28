type Props = {
  index: string;
  label: string;
  title?: React.ReactNode;
  aside?: React.ReactNode;
  id?: string;
};

/** Monospaced section label, animated hairline, optional editorial title. */
export function SectionHeading({ index, label, title, aside, id }: Props) {
  return (
    <header className="mb-12 md:mb-20">
      <div className="flex items-center justify-between gap-6 pb-5" data-reveal>
        <p className="label">
          <span className="text-neon-blue">{index}</span>
          <span className="mx-3 text-faint">/</span>
          {label}
        </p>
        {aside && <p className="label hidden sm:block">{aside}</p>}
      </div>
      <span className="hairline" data-line />
      {title && (
        <h2 id={id} className="display mt-10 max-w-[18ch] text-[clamp(34px,5.4vw,76px)] text-ink md:mt-14" data-reveal>
          {title}
        </h2>
      )}
    </header>
  );
}
