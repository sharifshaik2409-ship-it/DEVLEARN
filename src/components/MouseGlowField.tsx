import React, { useEffect, useRef } from 'react';

const GLOW_SELECTOR = [
  'section',
  'article',
  'form',
  'input',
  'textarea',
  'select',
  '[data-glow-box]',
  '.neon-panel',
  '.neon-card-blue',
  '.neon-card-violet',
  '.neon-card-emerald',
  '.neon-card-magenta',
  '.rounded-3xl',
  '.rounded-2xl',
  '.rounded-xl',
].join(',');

/**
 * Global GPU-composited mouse-movement spotlight & pink/violet border tracker.
 * Runs outside React state (requestAnimationFrame + CSS variables) for 60fps
 * silky feedback across Home, Learn, Build Resume, and every other page.
 */
export function MouseGlowField() {
  const orbRef = useRef<HTMLDivElement | null>(null);
  const trailRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(pointer: coarse)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight / 3;
    let currentX = targetX;
    let currentY = targetY;
    let trailX = targetX;
    let trailY = targetY;
    let rafId = 0;
    let activeEl: HTMLElement | null = null;
    let visible = false;

    const clearActive = () => {
      if (activeEl) {
        activeEl.removeAttribute('data-mouse-active');
        activeEl = null;
      }
    };

    const setActive = (el: HTMLElement | null, clientX: number, clientY: number) => {
      // Avoid lighting up the print resume white paper sheet interior
      if (el && (el.classList.contains('print-resume-sheet') || el.closest('.print-certificate-sheet'))) {
        clearActive();
        return;
      }
      if (activeEl !== el) {
        clearActive();
        if (el) {
          el.setAttribute('data-mouse-active', 'true');
          activeEl = el;
        }
      }
      if (el) {
        const rect = el.getBoundingClientRect();
        const lx = clientX - rect.left;
        const ly = clientY - rect.top;
        el.style.setProperty('--local-x', `${Math.round(lx)}px`);
        el.style.setProperty('--local-y', `${Math.round(ly)}px`);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      visible = true;

      const hit = (e.target as HTMLElement | null)?.closest?.(GLOW_SELECTOR) as HTMLElement | null;
      setActive(hit, e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      visible = false;
      clearActive();
    };

    const onPointerDown = (e: PointerEvent) => {
      const hit = (e.target as HTMLElement | null)?.closest?.(GLOW_SELECTOR) as HTMLElement | null;
      setActive(hit, e.clientX, e.clientY);
    };

    const tick = () => {
      currentX += (targetX - currentX) * 0.2;
      currentY += (targetY - currentY) * 0.2;
      trailX += (targetX - trailX) * 0.08;
      trailY += (targetY - trailY) * 0.08;

      if (orbRef.current) {
        orbRef.current.style.transform = `translate3d(${currentX - 180}px, ${currentY - 180}px, 0)`;
        orbRef.current.style.opacity = visible ? '1' : '0';
      }
      if (trailRef.current) {
        trailRef.current.style.transform = `translate3d(${trailX - 280}px, ${trailY - 280}px, 0)`;
        trailRef.current.style.opacity = visible ? '0.9' : '0';
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerleave', onPointerLeave);
      clearActive();
    };
  }, []);

  return (
    <div className="no-print pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden="true">
      {/* Slow trailing violet nebula halo */}
      <div
        ref={trailRef}
        className="w-[560px] h-[560px] rounded-full opacity-0 transition-opacity duration-500 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(168,85,247,0.16) 0%, rgba(236,72,153,0.08) 42%, transparent 72%)',
        }}
      />
      {/* Responsive pink-violet cursor spotlight */}
      <div
        ref={orbRef}
        className="w-[360px] h-[360px] rounded-full -mt-[560px] opacity-0 transition-opacity duration-300 will-change-transform"
        style={{
          background:
            'radial-gradient(circle, rgba(236,72,153,0.19) 0%, rgba(168,85,247,0.12) 45%, transparent 70%)',
        }}
      />
    </div>
  );
}
