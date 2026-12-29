import { Contact } from "@/components/contact";
import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import { Islands } from "@/components/islands";
import { Proof } from "@/components/proof";
import { Simulator } from "@/components/simulator";
import { Statement } from "@/components/statement";
import { site, siteUrl } from "@/lib/site";

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  url: siteUrl.href,
  sameAs: [site.github],
  knowsAbout: ["React", "Next.js", "TypeScript", "Vercel"],
};

export default function Page() {
  return (
    <>
      <a className="skip" href="#inhoud">
        Naar de inhoud
      </a>
      <Header />
      <main id="inhoud">
        <Hero />
        <Statement />
        <Simulator />
        <Islands />
        <Proof />
      </main>
      <Contact />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
