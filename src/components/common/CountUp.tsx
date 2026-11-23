import React, { useEffect, useRef, useState } from 'react';

/** Animates the first number found in `value` (keeps prefix like ₦ and suffix like %). */
export const CountUp: React.FC<{ value: string | number; duration?: number }> = ({ value, duration = 900 }) => {
  const text = String(value);
  const m = text.match(/^(\D*?)(\d[\d,]*\.?\d*)(.*)$/s);
  const target = m ? parseFloat(m[2].replace(/,/g, '')) : NaN;
  const [shown, setShown] = useState<number>(Number.isFinite(target) ? 0 : NaN);
  const raf = useRef<number>(0);

  useEffect(() => {
    if (!Number.isFinite(target)) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setShown(target); return; }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      setShown(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);

  if (!m || !Number.isFinite(target)) return <>{text}</>;
  const decimals = (m[2].split('.')[1] || '').length;
  const hasCommas = m[2].includes(',');
  const n = Number.isFinite(shown) ? shown : target;
  const body = hasCommas
    ? n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    : n.toFixed(decimals);
  return <>{m[1]}{body}{m[3]}</>;
};
