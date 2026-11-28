import { Hero } from "@/components/hero/Hero";
import { About } from "@/components/sections/About";
import { Expertise } from "@/components/sections/Expertise";
import { Projects } from "@/components/sections/Projects";
import { Experiments } from "@/components/sections/Experiments";
import { Experience } from "@/components/sections/Experience";
import { Contact } from "@/components/sections/Contact";
import { Footer } from "@/components/layout/Footer";

export default function Page() {
  return (
    <>
      <main>
        <Hero />
        <About />
        <Expertise />
        <Projects />
        <Experiments />
        <Experience />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
