# Project rules

- Keep static blog articles in the existing typed catalog and register their URLs in the sitemap; the listing, recommendations and prerendering consume that catalog.
- Test category-count changes alongside the catalog so content expansion cannot silently miss a requested category.
- Keep service content in the shared JSON catalog so routes, internal links and build-time public HTML use identical information.
- Preserve first-entry attribution in session storage through internal navigation so contact clicks retain their campaign; never store personal identifiers in campaign tags.
- Use build-time WebP transformations for imported photography and reserve image dimensions to reduce bandwidth and layout shifts.
- Emit real public text and page metadata in the existing prerender plugin; do not advertise private routes or fabricate article timestamps.
- Bound prerender output with a fixed page cap to prevent oversized deployments; test the generator in temporary directories without rebuilding the app.
- Share canonical origin, legacy URL aliases and featured article slugs between public navigation and prerendering; aliases serve recovery content, not simulated HTTP 301s.
- Share blog topic assignment, editorial fields, dates and related-link selection between the browser and prerender generator so public HTML matches the article model; unknown editorial facts stay empty.
- Render the Metricool pixel only inside the accepted-cookie boundary on public pages; never embed it in static HTML, so refusal prevents third-party requests.
- Generate content-hashed 1200×630 JPEG sharing renditions from the same article and service photographs during prerendering; emit one matching OG/Twitter image and remove inherited image metadata to keep static previews accurate and lightweight.
- Annual article updates preserve indexed slugs and historical statute dates; update both the catalog and editorial dates, and distinguish enacted rules from unconfirmed monetary forecasts so browser and prerender content stay consistent.
- Keep the privacy policy text in the shared JSON document read by both the page and the prerender plugin, so the public HTML and the rendered policy never diverge; update its date with every content change.
- Keep office facts used in structured data (service area, e-mail, registration) and the institutional "about" text in shared JSON read by both the browser components and the prerender plugin, so static HTML and rendered pages agree.
- Sitemap dates come from each page's own record (article dates, service `updatedAt`, `pageUpdates`, policy date); list pages take their newest article's date; never derive them from build time.
- Keep the home entry light: sections below the first screen, toasts and animation code mount through the shared deferred-ready hook, tracking loads the backend client on demand, and the hero preload mirrors the image `srcset`/`sizes`, so first paint never waits on code or images it does not show.
