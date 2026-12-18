import { lazy, Suspense } from "react";
import { useDeferredReady } from "@/hooks/useDeferredReady";

// The button only appears after scrolling, so its animation code loads after the first screen.
const Inner = lazy(() => import("./ScrollToTopButtonInner"));

const ScrollToTopButton = () => {
  const ready = useDeferredReady();
  return ready ? (
    <Suspense fallback={null}>
      <Inner />
    </Suspense>
  ) : null;
};

export default ScrollToTopButton;
