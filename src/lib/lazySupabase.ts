/**
 * Loads the backend client on demand, after the page has finished loading,
 * so visit and click tracking never competes with the first paint.
 */
const pageLoaded = () =>
  new Promise<void>((resolve) => {
    if (typeof document === "undefined" || document.readyState === "complete") return resolve();
    const done = () => resolve();
    window.addEventListener("load", done, { once: true });
    window.setTimeout(done, 5000);
  });

let client: Promise<typeof import("@/integrations/supabase/client")["supabase"]> | undefined;

export const loadSupabase = () =>
  (client ??= pageLoaded()
    .then(() => import("@/integrations/supabase/client"))
    .then((m) => m.supabase));
