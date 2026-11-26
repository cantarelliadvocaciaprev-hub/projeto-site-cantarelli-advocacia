import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CookieConsent from "./CookieConsent";

vi.mock("@/lib/analytics", () => ({ installClickTracking: vi.fn(), startWebVitals: vi.fn() }));

const pixelUrl = "https://tracker.metricool.com/c3po.jpg?hash=7a3823d7ca0b2c4f21f064f563348680";
const pixel = () => document.querySelector(`img[src="${pixelUrl}"]`);
const mount = (path = "/") => render(<MemoryRouter initialEntries={[path]}><CookieConsent /></MemoryRouter>);

describe("Metricool cookie consent", () => {
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  it("does not load before the visitor chooses", () => {
    mount();
    expect(pixel()).toBeNull();
  });
  it("does not load after refusing cookies", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Recusar" }));
    expect(localStorage.getItem("cookie-consent")).toBe("rejected");
    expect(pixel()).toBeNull();
  });
  it("loads the supplied pixel after accepting cookies", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Aceitar cookies" }));
    expect(pixel()).not.toBeNull();
  });
  it("loads on a later public page with saved acceptance", () => {
    localStorage.setItem("cookie-consent", "accepted");
    mount("/blog");
    expect(pixel()).not.toBeNull();
  });
  it("honors saved refusal", () => {
    localStorage.setItem("cookie-consent", "rejected");
    mount("/blog");
    expect(pixel()).toBeNull();
  });
  it("does not track private administration pages", () => {
    localStorage.setItem("cookie-consent", "accepted");
    mount("/admin/duvidas");
    expect(pixel()).toBeNull();
  });
});