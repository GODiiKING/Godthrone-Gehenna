import { useCallback, useEffect, useState } from 'react';
// Reveals `text` at `cps` chars/second. finish() completes instantly (click-to-skip).
export function useTypewriter(text, cps) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const start = performance.now();
    const id = setInterval(() => {
      const k = Math.min(text.length, Math.floor(((performance.now() - start) / 1000) * cps) + 1);
      setN(k); if (k >= text.length) clearInterval(id);
    }, 16);
    return () => clearInterval(id);
  }, [text, cps]);
  const finish = useCallback(() => setN(text.length), [text]);
  return { shown: text.slice(0, n), done: n >= text.length, finish };
}
