import { beforeEach, describe, expect, it, vi } from "vitest";

const { insert, from } = vi.hoisted(() => {
  const insert = vi.fn((_payload: Record<string, unknown>) => Promise.resolve({ error: null }));
  return { insert, from: vi.fn((_table: string) => ({ insert })) };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));
import { getSessionTrafficSource, trackPageView } from "./pageTracking";
import { buildWhatsAppUrl, openWhatsApp, trackWhatsAppClick } from "./whatsappTracking";

describe("session attribution across visit and WhatsApp events", () => {
  it("opens contact CTAs at the new official WhatsApp while preserving the message", () => {
    const message = "Olá, preciso de orientação sobre auxílio-acidente.";
    const url = new URL(buildWhatsAppUrl(message));
    expect(url.origin + url.pathname).toBe("https://wa.me/5581995441368");
    expect(url.searchParams.get("text")).toBe(message);
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    openWhatsApp("hero", message);
    expect(open).toHaveBeenCalledWith(url.href, "_blank", "noopener,noreferrer");
    open.mockRestore();
  });

  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    vi.clearAllMocks();
    window.gtag = vi.fn();
    window.fbq = vi.fn();
  });

  it("retains initial source, medium and campaign after internal navigation and reload", async () => {
    window.history.replaceState({}, "", "/?utm_source=instagram&utm_medium=social&utm_campaign=bio");
    getSessionTrafficSource();
    window.history.replaceState({}, "", "/blog");
    trackPageView("/blog");
    window.history.replaceState({}, "", "/contato?utm_source=facebook&utm_campaign=outro");
    trackWhatsAppClick("pagina-contato");
    // The backend client loads on demand, so the writes land asynchronously.
    await vi.waitFor(() => expect(from).toHaveBeenCalledTimes(2));
    expect(from.mock.calls.map(([name]) => name)).toEqual(["page_view_events", "whatsapp_click_events"]);
    for (const [payload] of insert.mock.calls) {
      expect(payload).toMatchObject({ source: "Instagram", medium: "social", campaign: "bio" });
    }
    expect(getSessionTrafficSource()).toMatchObject({ source: "Instagram", medium: "social", campaign: "bio" });
    expect(window.gtag).not.toHaveBeenCalled();
    expect(window.fbq).not.toHaveBeenCalled();
  });

  it("keeps advertising events blocked after explicit cookie refusal", () => {
    localStorage.setItem("cookie-consent", "rejected");
    trackWhatsAppClick("botao-flutuante");
    expect(window.gtag).not.toHaveBeenCalled();
    expect(window.fbq).not.toHaveBeenCalled();
  });
});