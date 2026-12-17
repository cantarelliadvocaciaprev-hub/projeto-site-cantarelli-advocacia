import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { prerenderBlogArticlesPlugin, buildSitemap, parseArticles } from "./prerender-blog-articles.mjs";
import sharp from "sharp";

test("prerender contains real article text, service text and correct page schema", async () => {
  const root = process.cwd();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cantarelli-prerender-"));
  try {
    fs.mkdirSync(path.join(dir, "src/data"), { recursive: true });
    for (const file of ["blogArticles.ts", "servicePages.json", "privacyPolicy.json"]) fs.copyFileSync(path.join(root, "src/data", file), path.join(dir, "src/data", file));
    fs.mkdirSync(path.join(dir, "src/components"), { recursive: true });
    fs.copyFileSync(path.join(root, "src/components/Hero.tsx"), path.join(dir, "src/components/Hero.tsx"));
    fs.mkdirSync(path.join(dir, "output"));
    fs.writeFileSync(path.join(dir, "output/index.html"), '<html><head><title>Fallback</title><meta property="og:image" content="https://example.com/old.jpg"><meta property="og:image:alt" content="Old image"><meta property="og:image:width" content="999"><meta property="og:image:height" content="999"><meta name="twitter:image" content="https://example.com/old.jpg"></head><body><div id="root"></div></body></html>');
    process.chdir(dir);
    const plugin = prerenderBlogArticlesPlugin();
    plugin.configResolved({ build: { outDir: "output" } });
    const catalog = parseArticles(fs.readFileSync("src/data/blogArticles.ts", "utf8"));
    const bundle = {};
    for (const basename of new Set([...catalog.map(article => article.imageBasename), "office-building.jpg"])) {
      assert.ok(basename, "Each catalog article has a photograph");
      const source = fs.readFileSync(path.join(root, "src/assets", basename === "office-building.jpg" ? basename : `blog/${basename}`));
      bundle[`assets/${path.parse(basename).name}-12345678.jpg`] = { type: "asset", names: [basename], source };
    }
    const emitted = [];
    await plugin.generateBundle.call({ emitFile(asset) { emitted.push(asset); } }, {}, bundle);
    for (const asset of emitted) {
      const dest = path.join("output", asset.fileName);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, asset.source);
      const metadata = await sharp(asset.source).metadata();
      assert.equal(metadata.width, 1200);
      assert.equal(metadata.height, 630);
      assert.ok(asset.source.length < 500_000, `Share image size: ${asset.fileName}`);
    }
    plugin.writeBundle();
    const article = fs.readFileSync("output/blog/aposentadoria-por-pontos-2026-regras/index.html", "utf8");
    assert.match(article, /62 \+ 42 = 104/);
    assert.match(article, /"dateModified":"2026-12-14"/);
    assert.match(article, /"@type":"BlogPosting"/);
    const service = fs.readFileSync("output/bpc-loas-recife/index.html", "utf8");
    assert.match(service, /"@type":"WebPage"/);
    assert.doesNotMatch(service, /"@type":"Article"/);
    assert.match(service, /<h2>/);
    const aliases = JSON.parse(fs.readFileSync(path.join(root, "src/data/publicUrls.json"), "utf8")).aliases;
    const articles = fs.readdirSync("output/blog").filter(name => name !== "index.html" && name !== "tema" && !Object.hasOwn(aliases, `/blog/${name}`));
    const assertPreview = (html, expectedName) => {
      const images = [...html.matchAll(/<meta property="og:image" content="([^"]+)"/g)];
      assert.equal(images.length, 1, expectedName);
      const url = new URL(images[0][1]);
      assert.equal(url.origin, "https://cantarelliadvocacia.com.br");
      assert.ok(path.basename(url.pathname).startsWith(`share-${expectedName}-`));
      assert.ok(fs.existsSync(path.join("output", url.pathname)));
      assert.ok(html.includes(`<meta name="twitter:image" content="${url.href}"`));
      assert.equal([...html.matchAll(/property="og:image:alt"/g)].length, 1);
      assert.doesNotMatch(html, /example\.com|content="999"/);
    };
    assert.equal(articles.length, 122);
    for (const slug of articles) {
      const html = fs.readFileSync(`output/blog/${slug}/index.html`, "utf8");
      assert.match(html, /<h2>/, slug);
      assert.equal([...html.matchAll(/<h1[ >]/g)].length, 1, slug);
      assert.ok([...html.matchAll(/href="\/blog\//g)].length >= 4, `hub and related articles: ${slug}`);
      const post = catalog.find(article => article.slug === slug);
      assertPreview(html, path.parse(post.imageBasename).name);
    }
    for (const page of JSON.parse(fs.readFileSync("src/data/servicePages.json", "utf8"))) {
      assertPreview(fs.readFileSync(`output/${page.slug}/index.html`, "utf8"), "office-building");
    }
    const privacyHtml = fs.readFileSync("output/politica-de-privacidade/index.html", "utf8");
    for (const section of JSON.parse(fs.readFileSync("src/data/privacyPolicy.json", "utf8")).sections) assert.ok(privacyHtml.includes(`<h2>${section.heading}</h2>`), section.heading);
    assert.match(privacyHtml, /<a href="https:\/\/lovable\.dev\/privacy">/);
    const home = fs.readFileSync("output/index.html", "utf8");
    assert.match(home, /Seu futuro planejado\. Sua previdência segura\./);
    assert.match(home, /A Cantarelli Advocacia é especialista em Direito Previdenciário/);
    for (const [alias, target] of Object.entries(aliases)) {
      const html = fs.readFileSync(path.join("output", alias, "index.html"), "utf8");
      assert.ok(html.includes(`href="https://cantarelliadvocacia.com.br${target}"`));
    }
    const sitemap = fs.readFileSync("output/sitemap.xml", "utf8");
    assert.equal([...sitemap.matchAll(/<loc>/g)].length, 146);
    for (const slug of ["atendimento-online", "sobre", "blog/bpc-loas-autista-negado-o-que-fazer", "blog/renda-familiar-bpc-autista-quem-entra-no-calculo", "blog/avaliacao-medica-social-bpc-autista-como-funciona", "contato", "blog/tema/bpc-loas-deficiencia"]) {
      assert.ok(sitemap.includes(`<loc>https://cantarelliadvocacia.com.br/${slug}</loc><lastmod>2026-12-17</lastmod>`), slug);
    }
    const about = fs.readFileSync("output/sobre/index.html", "utf8");
    assert.match(about, /"@type":"AboutPage"/);
    assert.match(about, /"about":\{"@id":"https:\/\/cantarelliadvocacia\.com\.br\/#organization"\}/);
    assert.match(about, /Em abril de 2012/);
    const online = fs.readFileSync("output/atendimento-online/index.html", "utf8");
    assert.match(online, /<h1>Advogado Previdenciário Online para Todo o Brasil<\/h1>/);
    assert.equal([...online.matchAll(/<details>/g)].length, 5);
    assert.match(online, /"@type":"Country","name":"Brasil"/);
    assert.match(online, /"propertyID":"Registro OAB\/PE","value":"28498"/);
    assert.match(online, /"email":"contato@cantarelliadvocacia\.com\.br"/);
    assert.doesNotMatch(fs.readFileSync("output/jaboatao/index.html", "utf8"), /atendimento remoto em Pernambuco/);
    assert.match(fs.readFileSync("output/contato/index.html", "utf8"), /atendimento online em todo o Brasil/);
    assert.match(home, /\+15 anos de experiência/);
    assert.doesNotMatch(home, /17\+ anos/);
    assert.doesNotMatch(sitemap, /\/admin|verificacao-deploy|<loc>https:\/\/www\./);
  } finally {
    process.chdir(root);
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("search and permitted training agents all exclude private pages", () => {
  const robots = fs.readFileSync("public/robots.txt", "utf8");
  for (const agent of ["OAI-SearchBot", "Claude-SearchBot", "PerplexityBot", "GPTBot", "ClaudeBot", "Google-Extended"]) {
    const group = robots.split(/\n\s*\n/).find(block => block.includes(`User-agent: ${agent}\n`));
    assert.ok(group, agent);
    assert.match(group, /Allow: \/\n/);
    assert.match(group, /Disallow: \/admin\//);
    assert.match(group, /Disallow: \/verificacao-deploy/);
  }
  assert.match(robots, /Sitemap: https:\/\/cantarelliadvocacia.com.br\/sitemap.xml/);
});

test("sitemap preserves unknown dates and adds only page-specific update dates", () => {
  const result = buildSitemap([{ slug: "changed", lastUpdated: "2026-11-09" }, { slug: "undated" }], [{ slug: "service", updatedAt: "2026-12-17" }], [{ slug: "seguranca" }, { slug: "sobre", modified: "2026-12-17" }], '<url><loc>https://cantarelliadvocacia.com.br/seguranca</loc><lastmod>2026-03-24</lastmod></url>');
  assert.match(result, /\/seguranca<\/loc><lastmod>2026-03-24/);
  assert.match(result, /\/sobre<\/loc><lastmod>2026-12-17/);
  assert.match(result, /\/service<\/loc><lastmod>2026-12-17/);
  assert.match(result, /\/changed<\/loc><lastmod>2026-11-09/);
  assert.match(result, /\/undated<\/loc><\/url>/);
});