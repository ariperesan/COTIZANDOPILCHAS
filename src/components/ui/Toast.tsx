import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export const Toast: React.FC<{ message: string | null; onClose: () => void }> = ({ message, onClose }) => {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-[60] flex justify-center">
      <AnimatePresence>
        {message && (
          <motion.p key={message} initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} className="max-w-md bg-night px-5 py-3.5 text-center font-semibold text-white shadow-[0_0_0_3px_#f39a0b]">
            {message}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
};
