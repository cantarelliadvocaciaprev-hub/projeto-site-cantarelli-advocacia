import { describe, expect, it } from "vitest";
import pages from "./servicePages.json";

const local = pages.filter(page => page.slug !== "atendimento-online");
const text = (page: (typeof pages)[number]) => [page.title, page.description, ...page.sections.map(section => `${section.heading} ${section.text}`), ...page.faq.map(faq => `${faq.question} ${faq.answer}`)].join(" ");

describe("local service information", () => {
  it("pairs the 2027 retirement points FAQ with the 94/104 requirements", () => {
    const page = pages.find(item => item.slug === "aposentadoria-recife")!;
    const faq = page.faq.find(item => item.question === "Quais são os pontos comuns em 2027?");
    expect(faq?.answer).toBe("94 para mulheres e 104 para homens, com 30 e 35 anos de contribuição, respectivamente.");
    expect(page.faq.some(item => item.question === "Quais são os pontos comuns em 2026?")).toBe(false);
  });
  it("uses the requested ten local addresses plus the national online page", () => {
    expect(pages.map((p) => p.slug)).toEqual(["advogado-previdenciario-recife", "bpc-loas-recife", "aposentadoria-recife", "auxilio-doenca-negado-recife", "pensao-por-morte-recife", "revisao-de-beneficios-recife", "planejamento-previdenciario-recife", "advogado-previdenciario-olinda", "jaboatao", "paulista", "atendimento-online"]);
  });
  for (const page of local) {
    it(`keeps at least 600 words and four to six FAQs for ${page.slug}`, () => {
      expect(text(page).split(/\s+/).length).toBeGreaterThanOrEqual(600);
      expect(page.faq.length).toBeGreaterThanOrEqual(4);
      expect(page.faq.length).toBeLessThanOrEqual(6);
    });
  }
});

describe("national online service", () => {
  it("says remote service covers all of Brazil, never only Pernambuco", () => {
    const all = pages.map(text).join(" ");
    expect(all).not.toContain("atendimento remoto em Pernambuco");
    expect(all.match(/atendimento online em todo o Brasil/g)!.length).toBeGreaterThanOrEqual(13);
  });
  it("answers the five requested questions without free offers or promised outcomes", () => {
    const page = pages.find(item => item.slug === "atendimento-online")!;
    expect(page.title).toBe("Advogado Previdenciário Online para Todo o Brasil");
    expect(page.faq.map(faq => faq.question)).toEqual(["Como funciona o atendimento online?", "Quais casos vocês atendem à distância?", "A perícia é feita em qual estado?", "Posso contratar um advogado previdenciário de outro estado?", "Como envio meus documentos com segurança?"]);
    expect(text(page)).not.toMatch(/grátis|gratuit|garantimos|causa ganha/i);
    expect(text(page)).toMatch(/não precisa viajar a Recife/);
  });
});
