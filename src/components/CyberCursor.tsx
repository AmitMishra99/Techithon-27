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

    const interactiveSelector =
      'a[href], button:not(:disabled), .event-card, [role="button"]:not([aria-disabled="true"]), [role="tab"]:not([aria-disabled="true"]), [role="menuitem"]:not([aria-disabled="true"]), label[for], summary';
    const formOrTextSelector =
      'form, input, textarea, select, [contenteditable="true"], [role="dialog"]';

    let isDraggingText = false;

    const setCursorVisible = (visible: boolean) => {
      dot.classList.toggle('is-visible', visible);
      ring.classList.toggle('is-visible', visible);
      if (!visible) {
        ring.classList.remove('is-hovering');
        dot.classList.remove('is-hovering');
      }
    };

    const isFormFieldElement = (el: EventTarget | null): boolean => {
      if (!(el instanceof Element)) return false;
      return Boolean(el.closest('input, textarea, select, [contenteditable="true"]'));
    };

    const isNativeOverrideActive = (target: Element | null): boolean => {
      return (
        document.body.classList.contains('cursor-native-mode') ||
        document.body.classList.contains('cursor-loading') ||
        Boolean(target?.closest('.gm-style')) ||
        Boolean(target?.closest(formOrTextSelector))
      );
    };

    const setWritingMode = (active: boolean) => {
      document.body.classList.toggle('cursor-native-mode', active);
      if (active) {
        setCursorVisible(false);
      }
    };

    const syncHoverState = (target: Element | null) => {
      const hoveringInteractive = Boolean(target?.closest(interactiveSelector));
      ring.classList.toggle('is-hovering', hoveringInteractive);
      dot.classList.toggle('is-hovering', hoveringInteractive);
    };

    const handleMouseMove = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;

      if (isNativeOverrideActive(target)) {
        setCursorVisible(false);
        return;
      }

      setCursorVisible(true);
      syncHoverState(target);
      const pos = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      dot.style.transform = pos;
      ring.style.transform = pos;
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (isNativeOverrideActive(target)) {
        setCursorVisible(false);
        return;
      }
      syncHoverState(target);
    };

    const handleMouseOut = (e: MouseEvent) => {
      const next = e.relatedTarget instanceof Element ? e.relatedTarget : null;
      if (next && !isNativeOverrideActive(next) && next.closest(interactiveSelector)) return;
      ring.classList.remove('is-hovering');
      dot.classList.remove('is-hovering');
    };

    const handleMouseLeaveWindow = () => {
      setCursorVisible(false);
    };

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest(formOrTextSelector) || target?.closest('.gm-style')) {
        setCursorVisible(false);
        return;
      }

      if (!target?.closest(interactiveSelector)) {
        isDraggingText = true;
        setWritingMode(true);
      }
    };

    const handleMouseUp = () => {
      if (!isDraggingText) return;
      isDraggingText = false;
      const selectionText = window.getSelection()?.toString() ?? '';
      if (!selectionText && !isFormFieldElement(document.activeElement)) {
        setWritingMode(false);
      }
    };

    const handleSelectionChange = () => {
      if (isDraggingText || isFormFieldElement(document.activeElement)) return;
      const selection = window.getSelection();
      const hasRangeSelection =
        selection?.type === 'Range' && Boolean(selection.toString());
      setWritingMode(hasRangeSelection);
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (isFormFieldElement(e.target)) {
        setWritingMode(true);
      }
    };

    const handleFocusOut = () => {
      requestAnimationFrame(() => {
        const selectionText = window.getSelection()?.toString() ?? '';
        if (!isFormFieldElement(document.activeElement) && !selectionText) {
          setWritingMode(false);
        }
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isFormFieldElement(e.target) || isFormFieldElement(document.activeElement)) {
        setWritingMode(true);
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    document.addEventListener('mouseover', handleMouseOver, { passive: true });
    document.addEventListener('mouseout', handleMouseOut, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeaveWindow);
    window.addEventListener('mousedown', handleMouseDown, { passive: true });
    window.addEventListener('mouseup', handleMouseUp, { passive: true });
    document.addEventListener('selectionchange', handleSelectionChange);
    document.addEventListener('focusin', handleFocusIn, { passive: true });
    document.addEventListener('focusout', handleFocusOut, { passive: true });
    window.addEventListener('keydown', handleKeyDown, { passive: true });

    return () => {
      document.body.classList.remove('cursor-native-mode');
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeaveWindow);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('selectionchange', handleSelectionChange);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <>
      <div ref={dotRef} id="cyber-cursor-dot" aria-hidden="true" />
      <div ref={ringRef} id="cyber-cursor-ring" aria-hidden="true" />
    </>
  );
}
