import { useEffect, useRef, useState } from "react";

interface IProps {
  value: number;
  format?: (value: number) => string;
  durationMs?: number;
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Counts up from the last shown value to `value`. Shows the final value at once with reduced motion. */
export default function AnimatedNumber({ value, format = String, durationMs = 700 }: IProps) {
  const [shown, setShown] = useState(prefersReducedMotion() ? value : 0);
  const fromRef = useRef(shown);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value);
      fromRef.current = value;
      return;
    }

    const from = fromRef.current;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      const next = Math.round(from + (value - from) * eased);
      setShown(next);
      fromRef.current = next;
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  return <>{format(shown)}</>;
}
