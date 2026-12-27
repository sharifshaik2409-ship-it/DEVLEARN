import { useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}

/**
 * Browser-side anti-tamper & content deterrence layer.
 * Note: Real security against hackers and payment fraud is enforced on the server
 * via HTTPS, rate limits, HMAC signature checks, auth verification, and hidden answer keys.
 */
export function SecurityShield() {
  const { showToast } = useApp();
  const lastNoticeRef = useRef(0);

  useEffect(() => {
    const notifyProtected = () => {
      const now = Date.now();
      if (now - lastNoticeRef.current > 6000) {
        lastNoticeRef.current = now;
        showToast('DEVLEARN content protection is active.', 'info');
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      notifyProtected();
    };

    const onDragStart = (e: DragEvent) => {
      if (e.target instanceof HTMLImageElement) {
        e.preventDefault();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Always allow normal editing shortcuts inside form inputs/editors
      if (isEditableTarget(e.target) && ctrlOrMeta && ['a', 'c', 'v', 'x', 'z', 'y'].includes(key)) {
        return;
      }

      // Deter casual DevTools / view-source / save-page shortcuts
      const isF12 = e.key === 'F12';
      const isDevTools = ctrlOrMeta && e.shiftKey && ['i', 'j', 'c', 'k'].includes(key);
      const isViewSource = ctrlOrMeta && key === 'u';
      const isSavePage = ctrlOrMeta && key === 's';

      if (isF12 || isDevTools || isViewSource || isSavePage) {
        e.preventDefault();
        notifyProtected();
      }
    };

    document.addEventListener('contextmenu', onContextMenu, { capture: true });
    document.addEventListener('dragstart', onDragStart, { capture: true });
    document.addEventListener('keydown', onKeyDown, { capture: true });

    return () => {
      document.removeEventListener('contextmenu', onContextMenu, { capture: true });
      document.removeEventListener('dragstart', onDragStart, { capture: true });
      document.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [showToast]);

  return null;
}
