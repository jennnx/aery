import { useEffect, useState } from 'react';

export function useTypewriter(text: string, start: boolean, speed: number) {
  const [displayed, setDisplayed] = useState('');
  useEffect(() => {
    if (!start) {
      setDisplayed('');
      return;
    }
    let i = 0;
    let cancelled = false;
    function type() {
      if (cancelled) return;
      if (i <= text.length) {
        setDisplayed(text.slice(0, i));
        i++;
        setTimeout(type, speed);
      }
    }
    type();
    return () => {
      cancelled = true;
    };
  }, [text, start, speed]);
  return displayed;
}
