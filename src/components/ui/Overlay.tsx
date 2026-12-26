import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { lockScroll } from '../../lib/scroll';

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  label: string;
  /** Desde dónde entra el panel. */
  from: 'left' | 'right' | 'bottom';
  className?: string;
  children: React.ReactNode;
}

const Panel: React.FC<Omit<OverlayProps, 'open'>> = ({ onClose, label, from, className = '', children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const unlock = lockScroll();
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab' || !ref.current) return;
      const items = Array.from(
        ref.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,textarea')
      ).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const [first, last] = [items[0], items[items.length - 1]];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      unlock();
      document.removeEventListener('keydown', onKey);
      before?.focus({ preventScroll: true });
    };
  }, []);

  const off = from === 'left' ? { x: '-100%' } : from === 'right' ? { x: '100%' } : { y: '100%' };
  const place = from === 'left' ? 'inset-y-0 left-0' : from === 'right' ? 'inset-y-0 right-0' : 'inset-x-0 bottom-0';
  return (
    <div className="fixed inset-0 z-50">
      <motion.div
        className="absolute inset-0 bg-night/75"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        data-lenis-prevent
        className={`on-light absolute ${place} overflow-y-auto overscroll-contain bg-cream-light text-night outline-none ${className}`}
        initial={off}
        animate={{ x: 0, y: 0 }}
        exit={off}
        transition={{ type: 'spring', stiffness: 260, damping: 34 }}
      >
        {children}
      </motion.div>
    </div>
  );
};

export const Overlay: React.FC<OverlayProps> = ({ open, ...rest }) => (
  <AnimatePresence>{open && <Panel key="panel" {...rest} />}</AnimatePresence>
);

export const CloseButton: React.FC<{ onClick: () => void; className?: string }> = ({ onClick, className = '' }) => (
  <button type="button" onClick={onClick} aria-label="Cerrar" className={`grid h-11 w-11 place-items-center bg-night text-white hover:bg-court ${className}`}>
    <X className="h-5 w-5" />
  </button>
);
