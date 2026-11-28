export type SectionId =
  | "home"
  | "about"
  | "expertise"
  | "projects"
  | "lab"
  | "experience"
  | "contact";

export const navigation: { id: SectionId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "projects", label: "Projects" },
  { id: "lab", label: "AI Lab" },
  { id: "experience", label: "Experience" },
  { id: "contact", label: "Contact" },
];
