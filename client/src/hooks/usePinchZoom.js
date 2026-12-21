import { useEffect, useRef } from "react";

const MAX_SCALE = 4;

const distance = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

// Instagram-style pinch to zoom: two fingers zoom and pan the target,
// and it springs back to normal on release. Returns [containerRef, targetRef].
export function usePinchZoom() {
  const containerRef = useRef(null);
  const targetRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    const target = targetRef.current;
    if (!container || !target) return;

    let startDist = 0;
    let startMid = { x: 0, y: 0 };
    let active = false;

    const mid = (t) => ({
      x: (t[0].clientX + t[1].clientX) / 2,
      y: (t[0].clientY + t[1].clientY) / 2,
    });

    const apply = (scale, x, y, animate) => {
      target.style.transition = animate ? "transform 220ms ease-out" : "none";
      target.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    };

    const onStart = (e) => {
      if (e.touches.length !== 2) return;
      active = true;
      startDist = distance(e.touches[0], e.touches[1]);
      startMid = mid(e.touches);
      container.style.zIndex = "30";
    };

    const onMove = (e) => {
      if (!active || e.touches.length !== 2) return;
      e.preventDefault();
      const scale = Math.min(MAX_SCALE, Math.max(1, distance(e.touches[0], e.touches[1]) / startDist));
      const m = mid(e.touches);
      apply(scale, m.x - startMid.x, m.y - startMid.y, false);
    };

    const onEnd = (e) => {
      if (!active || e.touches.length >= 2) return;
      active = false;
      apply(1, 0, 0, true);
      setTimeout(() => {
        if (!active) container.style.zIndex = "";
      }, 230);
    };

    container.addEventListener("touchstart", onStart, { passive: true });
    container.addEventListener("touchmove", onMove, { passive: false });
    container.addEventListener("touchend", onEnd);
    container.addEventListener("touchcancel", onEnd);
    return () => {
      container.removeEventListener("touchstart", onStart);
      container.removeEventListener("touchmove", onMove);
      container.removeEventListener("touchend", onEnd);
      container.removeEventListener("touchcancel", onEnd);
    };
  }, []);

  return [containerRef, targetRef];
}

export default usePinchZoom;
