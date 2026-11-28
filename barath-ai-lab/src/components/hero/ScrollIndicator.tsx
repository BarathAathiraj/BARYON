import { ScrollGlyph } from "@/components/shared/Icons";

/** White disc at the bottom-centre of the frame — scrolls to About. */
export function ScrollIndicator() {
  return (
    <a href="#about" className="scroll-indicator" data-hero aria-label="Scroll to About">
      <span className="scroll-indicator__disc">
        <ScrollGlyph />
      </span>
    </a>
  );
}
