import { Fragment, type ReactNode } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEO from "@/components/SEO";
import Breadcrumb from "@/components/Breadcrumb";
import { Button } from "@/components/ui/button";
import WhatsAppButton from "@/components/WhatsAppButton";
import policy from "@/data/privacyPolicy.json";

type Section = { heading: string; paragraphs: string[]; items?: string[]; after?: string[] };

const linkClass = "text-primary underline";

/** Renders "[texto](destino)" as a link; everything else stays plain text. */
function rich(text: string): ReactNode {
  return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!m) return <Fragment key={i}>{part}</Fragment>;
    if (m[2].startsWith("/")) return <Link key={i} className={linkClass} to={m[2]}>{m[1]}</Link>;
    const external = /^https?:/.test(m[2]);
    return <a key={i} className={linkClass} href={m[2]} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{m[1]}</a>;
  });
}

const COOKIES_HEADING = "5. Cookies e ferramentas de terceiros";

export default function Privacy() {
  return <div className="bg-background min-h-screen">
    <SEO title={policy.seoTitle} description={policy.description} canonical="https://cantarelliadvocacia.com.br/politica-de-privacidade" />
    <Header />
    <main id="main-content" className="container mx-auto px-4 pt-28 pb-16 max-w-3xl font-body text-foreground">
      <Breadcrumb items={[{ label: "Política de Privacidade", href: "/politica-de-privacidade" }]} />
      <h1 className="mt-6 text-3xl md:text-4xl font-bold">{policy.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">Última atualização: {policy.updatedAt}</p>
      <p className="mt-6 leading-relaxed">{policy.intro}</p>
      {(policy.sections as Section[]).map(section => (
        <section key={section.heading} className="mt-10 space-y-4">
          <h2 className="text-xl md:text-2xl font-bold">{section.heading}</h2>
          {section.paragraphs.map(text => <p key={text} className="leading-relaxed">{rich(text)}</p>)}
          {section.items && <ul className="list-disc space-y-3 pl-6 leading-relaxed">{section.items.map(item => <li key={item}>{rich(item)}</li>)}</ul>}
          {section.after?.map(text => <p key={text} className="leading-relaxed">{rich(text)}</p>)}
          {section.heading === COOKIES_HEADING && (
            <Button variant="outline" onClick={() => { localStorage.removeItem("cookie-consent"); window.location.reload(); }}>Rever escolha de cookies</Button>
          )}
        </section>
      ))}
      <p className="mt-10"><Link className={linkClass} to="/contato">Canais oficiais do escritório</Link></p>
    </main><Footer /><WhatsAppButton />
  </div>;
}
