import { useEffect, useRef, useState } from 'react';
// The UI is authored in the 1920x1080 reference frame and uniformly scaled to the stage (no distortion).
export function useStageScale() {
  const ref = useRef(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 1920));
    ro.observe(el); setScale(el.clientWidth / 1920);
    return () => ro.disconnect();
  }, []);
  return [ref, scale];
}
