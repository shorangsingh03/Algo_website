// Native hardware scroll engine — zero wheel-event hijacking, zero jank.
// FrameBackdrop already applies silky per-frame easing to the WebP canvas;
// letting the browser handle page scrolling natively keeps input latency at 0ms.

export const SMOOTH_SCROLL_INTERCEPT = false

export function useDesktopSmoothScroll(_enabled: boolean) {
  void _enabled
  // Intentionally native-scroll: avoids wheel-hijack lag and sticky desync.
}
