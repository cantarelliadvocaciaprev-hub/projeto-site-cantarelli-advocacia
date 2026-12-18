/**
 * Vite plugin: prerender per-article blog HTML with real head metadata.
 *
 * Social crawlers (WhatsApp/Facebook/LinkedIn/Twitter) don't run JS, so
 * react-helmet-async can't help them. This plugin emits
 *   dist/blog/<slug>/index.html
 * for each blog post — a copy of the built index.html with the head
 * rewritten to carry the article's title, description, canonical, og:*,
 * twitter:* and Article JSON-LD. Static hosting serves these files for
 * /blog/<slug>, giving each shared link a consistent, article-specific
 * preview. The SPA still hydrates from the same JS bundle.
 */
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { enrichArticle, topicFor, topics, relatedFor, sortUpdated, isoDate } from "../src/lib/blogEditorial.mjs";

const MAX_PRERENDER_PAGES = 1000;
const SITE_URL = "https://cantarelliadvocacia.com.br";
const readData = name => JSON.parse(fs.readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), "utf8"));
const publicUrls = readData("publicUrls");
// Office facts and the institutional text are shared with the browser components.
const officeProfile = readData("officeProfile");
const aboutPage = readData("aboutPage");

const FIELDS = ["slug", "title", "excerpt", "seoTitle", "metaDescription", "imageAlt", "date", "lastUpdated", "category"];

// Balanced array extraction avoids executing the typed article source during builds.
function extractArray(block, field) {
  const start = block.search(new RegExp(`${field}\\s*:\\s*\\[`));
  if (start < 0) return [];
  const begin = block.indexOf("[", start);
  let depth = 0, quoted = false, escaped = false;
  for (let i = begin; i < block.length; i++) {
    const c = block[i];
    if (quoted) { if (escaped) escaped = false; else if (c === "\\") escaped = true; else if (c === '"') quoted = false; continue; }
    if (c === '"') { quoted = true; continue; }
    if (c === "[") depth++;
    if (c === "]" && --depth === 0) {
      try { return JSON.parse(block.slice(begin, i + 1).replace(/([{,]\s*)(\w+)\s*:/g, '$1"$2":').replace(/,\s*([}\]])/g, "$1")); } catch { return []; }
    }
  }
  return [];
}

function dateValue(value) {
  if (!value) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const months = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const m = value.toLowerCase().match(/^(\d{1,2}) de ([a-zç]+),? (\d{4})$/);
  const month = m ? months.indexOf(m[2]) + 1 : 0;
  return m && month ? `${m[3]}-${String(month).padStart(2, "0")}-${m[1].padStart(2, "0")}` : undefined;
}

function extractField(block, field) {
  const re = new RegExp(`${field}\\s*:\\s*(?:\\r?\\n\\s*)?"((?:[^"\\\\]|\\\\.)*)"`);
  const m = block.match(re);
  return m ? m[1].replace(/\\"/g, '"').replace(/\\n/g, " ") : null;
}

export function parseArticles(src) {
  // Import identifier -> source basename
  const importMap = new Map();
  const importRe = /import\s+(\w+)\s+from\s+"@\/assets\/blog\/([^"?]+)(?:\?[^"]*)?"/g;
  for (const m of src.matchAll(importRe)) {
    importMap.set(m[1], m[2]);
  }

  const slugRe = /slug:\s*"([^"]+)"/g;
  const positions = [...src.matchAll(slugRe)];
  const articles = [];
  for (let i = 0; i < positions.length; i++) {
    const start = positions[i].index ?? 0;
    const end = i + 1 < positions.length ? positions[i + 1].index ?? src.length : src.length;
    const block = src.slice(start, end);

    const article = {};
    for (const f of FIELDS) article[f] = extractField(block, f);

    article.content = extractArray(block, "content");
    article.faq = extractArray(block, "faq");
    article.keyTakeaways = extractArray(block, "keyTakeaways");
    const imageMatch = block.match(/image\s*:\s*(\w+)/);
    article.imageBasename = imageMatch ? importMap.get(imageMatch[1]) ?? null : null;

    const tagsMatch = block.match(/tags\s*:\s*\[([\s\S]*?)\]/);
    article.tags = tagsMatch
      ? [...tagsMatch[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1])
      : [];

    if (article.slug && article.title) articles.push(article);
  }
  return articles.map(enrichArticle);
}

function truncate(text, max = 155) {
  if (!text) return "";
  const clean = text.trim();
  if (clean.length <= max) return clean;
  const slice = clean.slice(0, max - 1);
  const cut = slice.lastIndexOf(" ");
  return `${slice.slice(0, cut > 0 ? cut : max)}…`;
}

function escapeAttr(text) {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Strip existing head tags that we override, so nothing conflicts.
function stripConflictingHeadTags(html) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/i, "")
    .replace(
      /<meta\s+[^>]*?(name|property)\s*=\s*"(?:description|og:title|og:description|og:url|og:type|og:image(?::[^"\s]+)?|twitter:card|twitter:title|twitter:description|twitter:image(?::[^"\s]+)?)"[^>]*>\s*/gi,
      "",
    )
    .replace(/<link\s+[^>]*?rel\s*=\s*"canonical"[^>]*>\s*/gi, "")
    .replace(/<link\s+[^>]*?rel\s*=\s*"alternate"[^>]*?hreflang[^>]*>\s*/gi, "");
}

function buildHeadBlock(article, ogImageUrl, canonical, kind = "BlogPosting") {
  const title = truncate(article.seoTitle || `${article.title} | Cantarelli Advocacia`, 60);
  const description = truncate(article.metaDescription || article.excerpt);
  const ogTitle = article.title;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": kind,
    headline: article.title,
    description,
    ...(ogImageUrl ? { image: ogImageUrl } : {}),
    datePublished: isoDate(article.publishedAt),
    dateModified: isoDate(article.updatedAt),
    mainEntityOfPage: canonical,
    ...(kind === "AboutPage" ? { about: { "@id": `${SITE_URL}/#organization` }, mainEntity: { "@id": `${SITE_URL}/#organization` } } : {}),
    author: article.author ? { "@type": "Person", name: article.author } : undefined,
    publisher: {
      "@type": "Organization",
      name: "Cantarelli Advocacia",
    },
  };
  const isPost = kind === "BlogPosting";
  const breadcrumb = [{ "@type": "ListItem", position: 1, name: "Início", item: SITE_URL }];
  if (canonical !== SITE_URL) {
    if (isPost) {
      breadcrumb.push({ "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` });
      const topic = topicFor(article);
      breadcrumb.push({ "@type": "ListItem", position: 3, name: topic.title, item: `${SITE_URL}/blog/tema/${topic.slug}` });
    }
    breadcrumb.push({ "@type": "ListItem", position: breadcrumb.length + 1, name: article.title, item: canonical });
  }
  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": ["Organization", "LegalService"], "@id": `${SITE_URL}/#organization`, name: "Cantarelli Advocacia", url: SITE_URL, telephone: "+558130493799", email: officeProfile.email, identifier: officeProfile.identifier, areaServed: [...officeProfile.areaServedCities.map(name => ({ "@type": "City", name })), { "@type": "Country", name: officeProfile.areaServedCountry }], address: { "@type": "PostalAddress", streetAddress: "Estrada dos Remédios, 2115", addressLocality: "Recife", addressRegion: "PE", postalCode: "50720-715", addressCountry: "BR" } },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "Cantarelli Advocacia", url: SITE_URL },
      { "@type": "BreadcrumbList", itemListElement: breadcrumb },
      jsonLd,
      ...(isPost && article.faq?.length ? [{ "@type": "FAQPage", mainEntity: article.faq.map(faq => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })) }] : []),
    ],
  };

  return `
    <title>${escapeAttr(title)}</title>
    <meta name="description" content="${escapeAttr(description)}" />
    <link rel="canonical" href="${escapeAttr(canonical)}" />
    <link rel="alternate" hreflang="pt-br" href="${escapeAttr(canonical)}" />
    <link rel="alternate" hreflang="x-default" href="${escapeAttr(canonical)}" />
    <meta property="og:type" content="${isPost ? "article" : "website"}" />
    <meta property="og:title" content="${escapeAttr(ogTitle)}" />
    <meta property="og:description" content="${escapeAttr(description)}" />
    <meta property="og:url" content="${escapeAttr(canonical)}" />
    ${ogImageUrl ? `<meta property="og:image" content="${escapeAttr(ogImageUrl)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeAttr(article.imageAlt || article.title)}" />
    <meta name="twitter:image" content="${escapeAttr(ogImageUrl)}" />` : ""}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttr(ogTitle)}" />
    <meta name="twitter:description" content="${escapeAttr(description)}" />
    <script id="schema-public-page" type="application/ld+json">${JSON.stringify(graph).replace(/</g, "\\u003c")}</script>
  `;
}

// Build map: source basename ("foo.jpg") -> emitted fileName ("assets/foo-<hash>.jpg")
function buildAssetMap(bundle) {
  const map = new Map();
  const assetRe = /^(?:.*\/)?(.+)-[A-Za-z0-9_-]{8}\.(jpg|jpeg|png|webp|avif)$/i;
  for (const fileName of Object.keys(bundle)) {
    const info = bundle[fileName];
    if (info.type !== "asset") continue;
    const m = fileName.match(assetRe);
    if (!m) continue;
    const ext = m[2].toLowerCase();
    // Try common candidate basenames; imagetools may drop original ext.
    const candidates = [`${m[1]}.${ext}`, `${m[1]}.jpg`, `${m[1]}.jpeg`, `${m[1]}.png`];
    for (const c of candidates) if (!map.has(c)) map.set(c, fileName);
  }
  return map;
}

export function prerenderBlogArticlesPlugin() {
  const articlesPath = path.resolve(process.cwd(), "src/data/blogArticles.ts");
  let outDir = "dist";
  let bundleAssetMap = new Map();
  const shareAssetMap = new Map();
  let lcpFile;

  return {
    name: "prerender-blog-articles",
    apply: "build",
    configResolved(config) {
      outDir = config.build?.outDir || "dist";
    },
    // Capture hashed asset filenames while the bundle exists in memory.
    async generateBundle(_options, bundle) {
      bundleAssetMap = buildAssetMap(bundle);
      for (const [filename, asset] of Object.entries(bundle)) {
        if (asset.type !== "asset") continue;
        for (const original of [...(asset.originalFileNames ?? []), ...(asset.names ?? []), asset.name ?? ""]) {
          const basename = path.basename(original).split("?")[0];
          if (/\.(jpg|png|webp|avif)$/i.test(basename)) bundleAssetMap.set(basename, filename);
          if (basename === "hero-background-960.jpg") lcpFile = filename;
        }
      }
      // Separate sharing renditions keep the on-page photographs unchanged.
      const wanted = new Set([
        ...parseArticles(fs.readFileSync(articlesPath, "utf8")).map(article => article.imageBasename).filter(Boolean),
        "office-building.jpg",
      ]);
      const resized = new Map();
      for (const basename of wanted) {
        const built = bundleAssetMap.get(basename);
        const asset = built ? bundle[built] : undefined;
        if (!asset || asset.type !== "asset" || !asset.source) continue;
        let shareFile = resized.get(built);
        if (!shareFile) {
          const source = await sharp(Buffer.from(asset.source)).rotate()
            .resize(1200, 630, { fit: "cover" }).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
          const hash = createHash("sha256").update(source).digest("hex").slice(0, 12);
          shareFile = `assets/share-${path.parse(basename).name}-${hash}.jpg`;
          this.emitFile({ type: "asset", fileName: shareFile, source });
          resized.set(built, shareFile);
        }
        shareAssetMap.set(basename, shareFile);
      }
    },
    // Files are on disk here — clone dist/index.html into per-article HTMLs.
    writeBundle() {
      let src;
      try {
        src = fs.readFileSync(articlesPath, "utf-8");
      } catch {
        return;
      }
      const articles = parseArticles(src).slice(0, MAX_PRERENDER_PAGES - 32);
      if (articles.length === 0) return;

      const absOutDir = path.resolve(process.cwd(), outDir);
      const indexPath = path.join(absOutDir, "index.html");
      let baseHtml;
      try {
        baseHtml = fs.readFileSync(indexPath, "utf-8");
      } catch {
        console.warn("[prerender-blog] dist/index.html missing; skipping");
        return;
      }

      if (lcpFile) {
        // Mirror the hero <img> srcset/sizes so the browser preloads the same file it will display.
        const heroSizes = JSON.parse(fs.readFileSync(path.resolve("src/data/heroImage.json"), "utf8")).sizes;
        const heroSrcset = [[480, "hero-background-480.jpg"], [640, "hero-background-640.jpg"], [960, "hero-background-960.jpg"], [1280, "hero-background-1280.jpg"], [1600, "hero-background.jpg"]]
          .filter(([, name]) => bundleAssetMap.get(name)).map(([w, name]) => `/${bundleAssetMap.get(name)} ${w}w`).join(", ");
        baseHtml = baseHtml.replace("</head>", `<link rel="preload" as="image" href="/${lcpFile}" imagesrcset="${heroSrcset}" imagesizes="${heroSizes}" fetchpriority="high"></head>`);
        fs.writeFileSync(indexPath, baseHtml);
      }
      const noHeroPreload = baseHtml.replace(/<link[^>]+rel="preload"[^>]+as="image"[^>]*>/g, "");
      const wrap = (body) => `<main id="prerender-content" style="max-width:72rem;margin:auto;padding:2rem"><nav><a href="/">Cantarelli Advocacia</a> · <a href="/blog">Blog</a> · <a href="/contato">Contato</a></nav>${body}</main>`;
      const injectBody = (html, body) => html.replace('<div id="root"></div>', `<div id="root">${wrap(body)}</div>`);
      const sectionHtml = (sections) => sections.map((section,index) => section.type === "list" ? `<ul>${(section.items ?? []).map(item => `<li>${escapeAttr(item)}</li>`).join("")}</ul>` : section.type === "heading" ? `<h2 id="secao-${index}">${escapeAttr(section.text)}</h2>` : section.type === "subheading" ? `<h3 id="secao-${index}">${escapeAttr(section.text)}</h3>` : `<p>${escapeAttr(section.text)}</p>`).join("");
      const pages = JSON.parse(fs.readFileSync(path.resolve("src/data/servicePages.json"), "utf8"));
      let written = 0;
      for (const article of articles) {
        const canonical = `${SITE_URL}/blog/${article.slug}`;
        let ogImageUrl;
        if (article.imageBasename) {
          const built = bundleAssetMap.get(article.imageBasename);
          if (built) ogImageUrl = `${SITE_URL}/${built}`;
        }

        let html = stripConflictingHeadTags(noHeroPreload).replace(
          /<\/head>/i,
          `${buildHeadBlock(article, shareAssetMap.has(article.imageBasename) ? `${SITE_URL}/${shareAssetMap.get(article.imageBasename)}` : undefined, canonical)}</head>`,
        );

        const service = pages.find(page => page.slug === article.serviceSlug) ?? pages[0];
        const topic = topicFor(article);
        const related = relatedFor(article, articles);
        const dates = `${article.author ? `<p>Por ${escapeAttr(article.author)}</p>` : ""}${article.publishedAt ? `<p>Publicado em <time datetime="${article.publishedAt}">${article.publishedAt}</time></p>` : ""}${article.updatedAt ? `<p>Atualizado em <time datetime="${article.updatedAt}">${article.updatedAt}</time></p>` : ""}`;
        const answer = article.quickAnswer ? `<aside><h2>Resposta rápida</h2><p>${escapeAttr(article.quickAnswer)}</p></aside>` : "";
        const sources = article.sources.length ? `<h2>Fontes e base legal</h2><ul>${article.sources.map(source => `<li><a href="${escapeAttr(source.url)}">${escapeAttr(source.title)}</a></li>`).join("")}</ul>` : "";
        const toc = `<nav aria-label="Sumário do artigo"><h2>Neste artigo</h2><ul>${article.content.map((section,index) => ["heading","subheading"].includes(section.type) ? `<li><a href="#secao-${index}">${escapeAttr(section.text)}</a></li>` : "").join("")}</ul></nav>`;
        const fresh = article.asOf && article.asOfSource ? `<p>Valores e regras em vigor em ${escapeAttr(article.asOf)} — fonte: <a href="${escapeAttr(article.asOfSource)}">Fonte oficial</a></p>` : "";
        const reviewer = article.reviewedBy && isoDate(article.reviewedAt) ? `<p>Conteúdo revisado por ${escapeAttr(article.reviewedBy)} em ${escapeAttr(article.reviewedAt)}</p><a href="/#sobre">Conheça o escritório</a>` : "";
        html = injectBody(html, `<a href="/blog/tema/${topic.slug}">${escapeAttr(topic.title)}</a><h1>${escapeAttr(article.title)}</h1>${dates}${answer}${toc}${ogImageUrl ? `<img src="${ogImageUrl}" alt="${escapeAttr(article.imageAlt)}" width="1200" height="800" loading="lazy">` : ""}<h2>Pontos Principais</h2><ul>${article.keyTakeaways.map(item => `<li>${escapeAttr(item)}</li>`).join("")}</ul>${sectionHtml(article.content)}<h2>Perguntas frequentes</h2>${article.faq.map(faq => `<details><summary>${escapeAttr(faq.question)}</summary><p>${escapeAttr(faq.answer)}</p></details>`).join("")}${sources}${fresh}<aside><h2>Aviso</h2><p>Este conteúdo é informativo e não substitui a análise individual do seu caso.</p></aside>${reviewer}<a href="/${service.slug}">Orientação jurídica — atendimento online e em Recife</a><h2>Leia também</h2><ul>${related.map(other => `<li><a href="/blog/${other.slug}">${escapeAttr(other.title)}</a></li>`).join("")}</ul>`);
        const dest = path.join(absOutDir, "blog", article.slug, "index.html");
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, html);
        written += 1;
      }
      for (const page of pages) {
        const canonical = `${SITE_URL}/${page.slug}`;
        const seoTitle = page.slug === "advogado-previdenciario-recife" ? "Orientação Previdenciária em Recife | Cantarelli Advocacia" : page.seoTitle ?? `${page.title} | Cantarelli Advocacia`;
        const officeShare = shareAssetMap.get("office-building.jpg");
        const html = injectBody(stripConflictingHeadTags(noHeroPreload).replace("</head>", `${buildHeadBlock({ title: page.title, seoTitle, excerpt: page.description, imageAlt: "Fachada do escritório Cantarelli Advocacia na Madalena, Recife" }, officeShare ? `${SITE_URL}/${officeShare}` : undefined, canonical, "WebPage")}</head>`), `<h1>${escapeAttr(page.title)}</h1><p>${escapeAttr(page.description)}</p>${page.sections.map(section => `<h2>${escapeAttr(section.heading)}</h2><p>${escapeAttr(section.text)}</p>`).join("")}<h2>Perguntas frequentes</h2>${page.faq.map(faq => `<details><summary>${escapeAttr(faq.question)}</summary><p>${escapeAttr(faq.answer)}</p></details>`).join("")}<a href="https://wa.me/5581995441368">Fale com especialista</a>`).replace('content="article"', 'content="website"');
        const dest = path.join(absOutDir, page.slug, "index.html");
        fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, html);
      }
      for (const topic of topics) {
        const posts = sortUpdated(articles.filter(article => topicFor(article).slug === topic.slug));
        const canonical = `${SITE_URL}/blog/tema/${topic.slug}`;
        const body = `<h1>${escapeAttr(topic.title)}</h1><p>${escapeAttr(topic.description)}</p><a href="/${topic.serviceSlug}">Orientação jurídica — atendimento online e em Recife</a><ul>${posts.map(post => `<li><a href="/blog/${post.slug}">${escapeAttr(post.title)}</a><p>${escapeAttr(post.excerpt)}</p></li>`).join("")}</ul>`;
        const html = injectBody(stripConflictingHeadTags(noHeroPreload).replace("</head>",`${buildHeadBlock({title:topic.title,seoTitle:`${topic.title} | Cantarelli Advocacia`,excerpt:topic.description},undefined,canonical,"WebPage")}</head>`),body);
        const dest = path.join(absOutDir,"blog","tema",topic.slug,"index.html"); fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,html);
      }
      // The privacy policy text is shared with the browser page (src/data/privacyPolicy.json).
      const privacy = JSON.parse(fs.readFileSync(path.resolve("src/data/privacyPolicy.json"), "utf8"));
      const privacyRich = text => escapeAttr(text).replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
      const privacyBody = `<h1>${escapeAttr(privacy.title)}</h1><p>Última atualização: ${escapeAttr(privacy.updatedAt)}</p><p>${escapeAttr(privacy.intro)}</p>${privacy.sections.map(section => `<h2>${escapeAttr(section.heading)}</h2>${section.paragraphs.map(text => `<p>${privacyRich(text)}</p>`).join("")}${section.items ? `<ul>${section.items.map(item => `<li>${privacyRich(item)}</li>`).join("")}</ul>` : ""}${(section.after ?? []).map(text => `<p>${privacyRich(text)}</p>`).join("")}`).join("")}`;
      const aboutBody = `<h1>${escapeAttr(aboutPage.title)}</h1><p>${escapeAttr(aboutPage.intro)}</p>${aboutPage.sections.map(section => `<h2>${escapeAttr(section.heading)}</h2>${section.paragraphs.map(text => `<p>${privacyRich(text)}</p>`).join("")}${section.items ? `<ul>${section.items.map(item => `<li>${privacyRich(item)}</li>`).join("")}</ul>` : ""}${(section.after ?? []).map(text => `<p>${privacyRich(text)}</p>`).join("")}`).join("")}<a href="https://wa.me/5581995441368">Fale com especialista</a>`;
      // Institutional HTML remains meaningful even before the application loads.
      const staticPages = [
        { slug: "contato", modified: publicUrls.pageUpdates?.["/contato"], title: "Contato, Endereço e Horário | Cantarelli Advocacia", description: "Cantarelli Advocacia: escritório na Madalena, Recife/PE, e atendimento online em todo o Brasil. Telefones oficiais, WhatsApp, horário e como chegar.", body: "<h1>Contato, endereço e horário – Recife/PE e atendimento online em todo o Brasil</h1><p>A Cantarelli Advocacia atende presencialmente na Madalena, em Recife, e de forma online, por videochamada e WhatsApp, para todo o Brasil.</p><p>Estrada dos Remédios, 2115, Madalena, Recife – PE, CEP 50720-715.</p><p>Telefone: (81) 3049-3799. WhatsApp: (81) 99544-1368.</p><p>Segunda a quinta: 08:30–17:00. Sexta: 08:30–12:00.</p><h2>Onde atendemos: Recife, Região Metropolitana e todo o Brasil (online)</h2><p><a href=\"/atendimento-online\">Atendimento online para todo o Brasil</a></p><a href=\"https://wa.me/5581995441368\">Fale com especialista</a>" },
        { slug: "sobre", kind: "AboutPage", modified: publicUrls.pageUpdates?.["/sobre"], title: aboutPage.seoTitle, description: aboutPage.description, body: aboutBody },
        { slug: "blog", modified: latest(articles), title: "Blog Previdenciário | Cantarelli Advocacia", description: "Artigos, notícias e atualizações sobre Direito Previdenciário, INSS, aposentadorias, BPC/LOAS e mais. Conteúdo atualizado por especialistas.", body: `<nav aria-label="Temas do blog">${topics.map(topic => `<a href="/blog/tema/${topic.slug}">${escapeAttr(topic.title)}</a>`).join(" · ")}</nav><h1>Blog</h1><p>Novidades do INSS, regras de aposentadoria e dicas para garantir seus direitos.</p><ul>${sortUpdated(articles).map(article => `<li><a href="/blog/${article.slug}">${escapeAttr(article.title)}</a><p>${escapeAttr(article.excerpt)}</p></li>`).join("")}</ul>` },
        { slug: "seguranca", title: "Segurança | Cantarelli Advocacia", description: "Confira os canais oficiais e proteja-se contra golpes do falso advogado.", body: "<h1>Sua Segurança é Nossa Prioridade</h1><p>Confirme contatos pelos canais oficiais. Desconfie de pedidos de pagamento para liberar valores.</p><a href=\"/contato\">Contatos oficiais</a>" },
        { slug: "trabalhe-conosco", title: "Trabalhe Conosco | Cantarelli Advocacia", description: "Conheça os setores do escritório e envie sua candidatura pelo formulário.", body: "<h1>Trabalhe Conosco</h1><p>Conheça os setores da Cantarelli Advocacia e envie sua candidatura pelo formulário do site.</p>" },
        { slug: "politica-de-privacidade", modified: isoDate(privacy.updatedAt.replace(/ de (\d{4})$/, " $1")), title: privacy.seoTitle, description: privacy.description, body: privacyBody }
      ];
      for (const page of staticPages) {
        const html = injectBody(stripConflictingHeadTags(noHeroPreload).replace("</head>", `${buildHeadBlock({ title: page.title, seoTitle: page.title, excerpt: page.description }, undefined, `${SITE_URL}/${page.slug}`, page.kind ?? "WebPage")}</head>`), page.body).replace('content="article"', 'content="website"');
        const dest = path.join(absOutDir, page.slug, "index.html"); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, html);
      }
      const heroPath = path.resolve("src/components/Hero.tsx");
      const heroSource = fs.existsSync(heroPath) ? fs.readFileSync(heroPath, "utf8") : "";
      const heroText = value => value.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
      const h1 = heroText(heroSource.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "Seu futuro planejado. Sua previdência segura.");
      const paragraphs = [...heroSource.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].filter(match => !match[1].includes("{"))
        // The lead paragraph is sized like the hero's so the first paint already shows the page's main text.
        .map((match, index) => `<p${index === 0 ? ' style="font-size:1.375rem;line-height:1.7"' : ""}>${escapeAttr(heroText(match[1]))}</p>`).join("");
      const featured = publicUrls.featuredSlugs.flatMap(slug => articles.filter(article => article.slug === slug));
      const homeBody = `<h1>${escapeAttr(h1)}</h1>${paragraphs}<h2>Áreas de Atuação</h2><ul>${pages.map(page => `<li><a href="/${page.slug}">${escapeAttr(page.title)}</a></li>`).join("")}</ul><h2>Blog</h2><ul>${featured.map(article => `<li><a href="/blog/${article.slug}">${escapeAttr(article.title)}</a></li>`).join("")}</ul><a href="/sobre">Sobre a Cantarelli Advocacia</a> <a href="https://wa.me/5581995441368">Agende seu atendimento</a>`;
      fs.writeFileSync(indexPath, injectBody(stripConflictingHeadTags(baseHtml).replace("</head>", `${buildHeadBlock({ title: "Advogado Previdenciário em Recife | Cantarelli Advocacia", seoTitle: "Advogado Previdenciário em Recife | Cantarelli Advocacia", excerpt: "Escritório especialista em Direito Previdenciário em Recife/PE: aposentadorias, BPC LOAS, revisões e defesa contra o INSS. +15 anos de experiência." }, undefined, SITE_URL, "WebPage")}</head>`), homeBody));
      // Recovery pages are real HTML with the destination canonical, NOT HTTP redirects.
      for (const [alias, target] of Object.entries(publicUrls.aliases)) {
        const source = path.join(absOutDir, target, "index.html");
        if (!fs.existsSync(source)) continue;
        const dest = path.join(absOutDir, alias, "index.html");
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(source, dest);
      }
      const sitemapPath = path.resolve("public/sitemap.xml");
      const existing = fs.existsSync(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : "";
      const sitemap = buildSitemap(articles, pages, staticPages, existing);
      fs.writeFileSync(path.join(absOutDir, "sitemap.xml"), sitemap);
      console.log(`[prerender-blog] wrote ${written} articles, home, ${pages.length + staticPages.length} public pages and sitemap`);
    },
  };
}

// A list page changes when its newest article does.
const latest = posts => posts.map(post => isoDate(post.updatedAt || post.lastUpdated)).filter(Boolean).sort().pop();

export function buildSitemap(articles, services, staticPages, existing = "") {
  // Dates come from each page's own record; unknown existing dates are preserved; never use build time or today's date.
  const oldDates = new Map([...existing.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(match => {
    const loc = match[1].match(/<loc>(.*?)<\/loc>/)?.[1]?.replace(/\/$/, "");
    return [loc, match[1].match(/<lastmod>(.*?)<\/lastmod>/)?.[1]];
  }));
  const entries = [
    { url: SITE_URL, modified: publicUrls.pageUpdates?.["/"] },
    ...staticPages.map(page => ({ url: `${SITE_URL}/${page.slug}`, modified: page.modified })),
    ...services.map(page => ({ url: `${SITE_URL}/${page.slug}`, modified: page.updatedAt })),
    ...topics.map(topic => ({ url: `${SITE_URL}/blog/tema/${topic.slug}`, modified: latest(articles.filter(article => topicFor(article).slug === topic.slug)) })),
    ...articles.map(article => ({ url: `${SITE_URL}/blog/${article.slug}`, modified: isoDate(article.updatedAt || article.lastUpdated) })),
  ];
  const urls = [...new Map(entries.map(entry => [entry.url, entry])).values()];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(entry => {
    const modified = entry.modified ?? oldDates.get(entry.url);
    return `  <url><loc>${escapeAttr(entry.url)}</loc>${modified ? `<lastmod>${escapeAttr(modified)}</lastmod>` : ""}</url>`;
  }).join("\n")}\n</urlset>\n`;
}

