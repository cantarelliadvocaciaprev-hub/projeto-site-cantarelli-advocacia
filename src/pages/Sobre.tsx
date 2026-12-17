import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import Breadcrumb from "@/components/Breadcrumb";
import LegalServiceSchema from "@/components/schemas/LegalServiceSchema";
import WhatsAppButton from "@/components/WhatsAppButton";
import { Button } from "@/components/ui/button";
import { openWhatsApp } from "@/lib/whatsappTracking";
import officeImage from "@/assets/office-building.jpg?format=webp&quality=78";
import about from "@/data/aboutPage.json";

type Section = { heading: string; paragraphs: string[]; items?: string[]; after?: string[] };

const SITE = "https://cantarelliadvocacia.com.br";
const linkClass = "text-primary underline";

/** Renders "[texto](destino)" as a link; everything else stays plain text. */
function rich(text: string): ReactNode {
  return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!m) return <Fragment key={i}>{part}</Fragment>;
    return <Link key={i} className={linkClass} to={m[2]}>{m[1]}</Link>;
  });
}

const aboutSchema = {
  "@context": "https://schema.org",
  "@type": "AboutPage",
  "@id": `${SITE}/sobre#aboutpage`,
  url: `${SITE}/sobre`,
  name: about.title,
  description: about.description,
  inLanguage: "pt-BR",
  about: { "@id": `${SITE}/#organization` },
  mainEntity: { "@id": `${SITE}/#organization` },
};

export default function Sobre() {
  return <div className="min-h-screen bg-background">
    <SEO title={about.seoTitle} description={about.description} canonical={`${SITE}/sobre`} />
    <LegalServiceSchema />
    <script id="schema-about-page" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutSchema) }} />
    <Header />
    <main id="main-content" className="pt-28 pb-16">
      <div className="container mx-auto px-4 max-w-5xl">
        <Breadcrumb items={[{ label: "Sobre", href: "/sobre" }]} />
        <h1 className="text-3xl md:text-5xl font-display font-bold mt-8 mb-6 leading-tight">{about.title}</h1>
        <p className="text-lg text-muted-foreground mb-6">{about.intro}</p>
        <Button onClick={() => openWhatsApp("pagina-contato", "Olá, li a página Sobre a Cantarelli Advocacia (/sobre) e gostaria de atendimento.")}>Fale com especialista</Button>
        <img src={officeImage} width={1600} height={1066} loading="lazy" decoding="async" alt="Fachada do escritório Cantarelli Advocacia na Madalena, Recife" className="w-full h-64 md:h-96 object-cover rounded-lg my-8" />
        {(about.sections as Section[]).map(section => <section key={section.heading} className="py-5">
          <h2 className="text-2xl font-display font-bold mb-4">{section.heading}</h2>
          <div className="space-y-4 text-base md:text-lg leading-relaxed text-foreground/90">
            {section.paragraphs.map(text => <p key={text}>{rich(text)}</p>)}
            {section.items && <ul className="list-disc space-y-2 pl-6">{section.items.map(item => <li key={item}>{rich(item)}</li>)}</ul>}
            {section.after?.map(text => <p key={text}>{rich(text)}</p>)}
          </div>
        </section>)}
      </div>
    </main>
    <Footer /><WhatsAppButton />
  </div>;
}
