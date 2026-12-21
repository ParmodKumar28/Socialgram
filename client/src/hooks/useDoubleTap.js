import { useCallback, useEffect, useRef } from "react";

const DOUBLE_TAP_MS = 300;

// One click handler that tells single taps from double taps.
// Use it on onClick only (never together with onDoubleClick, which would fire twice).
export function useDoubleTap({ onSingleTap, onDoubleTap, delay = DOUBLE_TAP_MS }) {
  const timerRef = useRef(null);
  const singleRef = useRef(onSingleTap);
  const doubleRef = useRef(onDoubleTap);
  singleRef.current = onSingleTap;
  doubleRef.current = onDoubleTap;

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return useCallback(
    (e) => {
      e?.stopPropagation?.();
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        doubleRef.current?.();
        return;
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        singleRef.current?.();
      }, delay);
    },
    [delay]
  );
}

export default useDoubleTap;
