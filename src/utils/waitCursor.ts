import { useEffect } from 'react';

let activeWaitCount = 0;

function syncWaitCursorClass() {
  if (typeof document === 'undefined') return;
  document.body.classList.toggle('cursor-loading', activeWaitCount > 0);
}

export function pushWaitCursor(): void {
  activeWaitCount += 1;
  syncWaitCursorClass();
}

export function popWaitCursor(): void {
  activeWaitCount = Math.max(0, activeWaitCount - 1);
  syncWaitCursorClass();
}

export function useWaitCursor(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    pushWaitCursor();
    return () => {
      popWaitCursor();
    };
  }, [active]);
}
