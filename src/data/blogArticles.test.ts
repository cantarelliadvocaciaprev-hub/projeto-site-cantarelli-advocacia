import { describe, expect, it } from "vitest";
import { blogArticles } from "./blogArticles";

describe("Ampliação das categorias com menos de quatro artigos", () => {
  const expectedCounts = [
    ["Auxílio-Doença", 7],
    ["Aposentadoria por Invalidez", 7],
    ["Aposentadoria PcD", 6],
    ["Reforma da Previdência", 6],
    ["Pensões", 8],
    ["Revisão", 7],
    ["Contribuição", 8],
    ["Acidente de Trabalho", 7],
    ["Autismo", 10],
  ] as const;

  for (const [category, count] of expectedCounts) {
    it(`mantém a contagem de artigos em ${category}`, () => {
      expect(blogArticles.filter((article) => article.category === category)).toHaveLength(count);
    });
  }

  it("mantém endereços únicos para os 122 artigos", () => {
    expect(blogArticles).toHaveLength(122);
    expect(new Set(blogArticles.map((article) => article.slug)).size).toBe(122);
  });

  it("applies the 2027 general transition of 94 and 104 points", () => {
    const article = blogArticles.find(item => item.slug === "aposentadoria-por-pontos-2026-regras");
    expect(article?.keyTakeaways[0]).toMatch(/94 pontos.*104 pontos/);
    const text = article?.content.map(section => section.text ?? section.items?.join(" ")).join(" ");
    expect(text).not.toMatch(/93 pontos|103 pontos/);
    expect(text).toContain("62 + 42 = 104");
    expect(article?.metaDescription).toMatch(/94 pontos.*104/);
  });
});

describe("Regras anuais de 2027 e preservação histórica", () => {
  const textOf = (slug: string) => {
    const article = blogArticles.find(item => item.slug === slug);
    expect(article).toBeDefined();
    return article!.content.map(section => section.text ?? section.items?.join(" ") ?? "").join(" ");
  };

  it("mantém 30/35 anos de contribuição e passa a idade progressiva comum a 60/65", () => {
    const text = textOf("regras-transicao-aposentadoria-marco-2026");
    expect(text).toMatch(/60 anos.*65 anos.*30 e 35 anos/);
    expect(text).not.toMatch(/59 anos e seis meses|64 anos e seis meses/);
    expect(text).toMatch(/direito adquirido/i);
  });

  it("aplica 89/99 pontos e 55/60 anos na transição do professor no RGPS", () => {
    const text = textOf("aposentadoria-professor-2026-regras-requisitos");
    expect(text).toMatch(/89 pontos.*99 pontos/);
    expect(text).toMatch(/55 anos.*60 anos/);
    expect(text).toMatch(/25 anos.*30 anos/);
    expect(text).not.toMatch(/87 pontos|97 pontos/);
  });

  it("preserva o ano da lei e seu cronograma de 10/15 dias", () => {
    const text = textOf("licenca-paternidade-lei-15371-2026");
    expect(text).toContain("15.371/2026");
    expect(text).not.toContain("15.371/2027");
    expect(text).toMatch(/10 dias em 2027.*15 em 2028/);
    expect(text).toMatch(/condição fiscal/);
  });

  it("não converte o reajuste de 3,9% nem o teto de 2026 em valores oficiais de 2027", () => {
    for (const slug of ["reajuste-aposentadoria-inss-2026-como-funciona", "teto-inss-2026-valor-como-chegar"]) {
      const text = textOf(slug);
      expect(text).not.toMatch(/3,9%|8\.475,55|8\.157,41/);
      expect(text).toMatch(/publicação oficial/);
    }
  });

  it("preserva o ano de publicação e a URL indexada ao atualizar o conteúdo", () => {
    const article = blogArticles.find(item => item.slug === "valor-auxilio-doenca-como-calcular")!;
    expect(article.date).toBe("15 de Outubro, 2026");
    expect(article.lastUpdated).toBe("14 de Dezembro, 2026");
    expect(blogArticles.some(item => item.slug === "aposentadoria-por-pontos-2027-regras")).toBe(false);
  });
});

describe("Artigos de BPC para autismo", () => {
  const slugs = ["bpc-loas-autista-negado-o-que-fazer", "renda-familiar-bpc-autista-quem-entra-no-calculo", "avaliacao-medica-social-bpc-autista-como-funciona"];
  it("traz pontos principais, perguntas frequentes e nenhuma promessa ou oferta sem custo", () => {
    for (const slug of slugs) {
      const article = blogArticles.find(item => item.slug === slug)!;
      expect(article.category).toBe("Autismo");
      expect(article.keyTakeaways.length).toBeGreaterThanOrEqual(3);
      expect(article.faq!.length).toBeGreaterThanOrEqual(3);
      expect(JSON.stringify(article)).not.toMatch(/grátis|gratuit|garantimos|causa ganha/i);
    }
  });
});
