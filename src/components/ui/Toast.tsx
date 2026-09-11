import React, { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';

interface ToastProps {
  message: string | null;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ message, onClose }) => {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      onClose();
    }, 4000);
    return () => clearTimeout(timer);
  }, [message, onClose]);

  if (!message) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-bounce-short">
      <div className="bg-cp-dark-card border-2 border-cp-gold text-white px-4 py-3 rounded-2xl shadow-street-gold flex items-center gap-3">
        <Sparkles className="w-5 h-5 text-cp-gold shrink-0 animate-pulse" />
        <span className="text-xs sm:text-sm font-semibold text-cp-cream-light font-heading tracking-wide">
          {message}
        </span>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-cp-royal text-gray-400 hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
