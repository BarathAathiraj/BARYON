import { profile } from "@/data/profile";

export function Footer() {
  return (
    <footer className="mx-auto w-[min(1300px,86vw)] pb-10 max-[900px]:w-[88vw]">
      <span className="hairline" />
      <div className="flex flex-wrap items-center justify-between gap-4 pt-6">
        <p className="label">
          © {profile.year} {profile.name} — {profile.role}
        </p>
        <a href="#home" className="label text-link">
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}
