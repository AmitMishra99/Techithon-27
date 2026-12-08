import { useEffect, useRef } from 'react';

export function CyberCursor() {
  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    const interactiveSelector = 'a, button, .event-card, input, select, [role="button"]';

    const setCursorVisible = (visible: boolean) => {
      dot.classList.toggle('is-visible', visible);
      ring.classList.toggle('is-visible', visible);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('.gm-style')) {
        setCursorVisible(false);
        return;
      }
      setCursorVisible(true);
      const pos = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      dot.style.transform = pos;
      ring.style.transform = pos;
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('.gm-style')) {
        setCursorVisible(false);
        return;
      }
      if (target?.closest(interactiveSelector)) {
        ring.classList.add('is-hovering');
        dot.classList.add('is-hovering');
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const next = e.relatedTarget as HTMLElement | null;
      if (next?.closest(interactiveSelector)) return;
      ring.classList.remove('is-hovering');
      dot.classList.remove('is-hovering');
    };

    const handleMouseLeaveWindow = () => {
      setCursorVisible(false);
      ring.classList.remove('is-hovering', 'is-clicking');
      dot.classList.remove('is-hovering');
    };

    const handleMouseDown = () => ring.classList.add('is-clicking');
    const handleMouseUp = () => ring.classList.remove('is-clicking');

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseover', handleMouseOver, { passive: true });
    document.addEventListener('mouseout', handleMouseOut, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeaveWindow);
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('mouseup', handleMouseUp, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeaveWindow);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return (
    <>
      <div ref={dotRef} id="cyber-cursor-dot" aria-hidden="true" />
      <div ref={ringRef} id="cyber-cursor-ring" aria-hidden="true" />
    </>
  );
}
