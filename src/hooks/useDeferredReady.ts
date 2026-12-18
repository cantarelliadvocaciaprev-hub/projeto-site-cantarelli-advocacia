import { useEffect, useState } from "react";

/**
 * Becomes true once the first screen is done: after the page load plus an idle
 * moment, or as soon as the visitor scrolls, taps or types. Used to keep
 * below-the-fold code out of the first paint.
 */
let ready = false;
const listeners = new Set<() => void>();
let armed = false;

const fire = () => {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
  listeners.clear();
};

const arm = () => {
  if (armed || typeof window === "undefined") return;
  armed = true;
  if (window.location.hash) return fire();
  const idle = () => {
    const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    if (ric) ric(fire, { timeout: 2000 });
    else window.setTimeout(fire, 200);
  };
  if (document.readyState === "complete") idle();
  else window.addEventListener("load", idle, { once: true });
  for (const type of ["scroll", "pointerdown", "keydown", "touchstart"]) {
    window.addEventListener(type, fire, { once: true, passive: true });
  }
};

export const useDeferredReady = () => {
  const [value, setValue] = useState(ready);
  useEffect(() => {
    if (ready) return setValue(true);
    const l = () => setValue(true);
    listeners.add(l);
    arm();
    return () => {
      listeners.delete(l);
    };
  }, []);
  return value;
};
