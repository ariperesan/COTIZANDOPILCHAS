import React, { useState } from 'react';
import { X, Lock, KeyRound, ShieldAlert, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onShowToast: (msg: string) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onShowToast,
}) => {
  const { loginAdmin } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginAdmin(password)) {
      setError(false);
      setPassword('');
      onShowToast('¡Bienvenido al Panel de Staff de Cotizando Pilchas!');
      onSuccess();
    } else {
      setError(true);
      onShowToast('Clave de acceso incorrecta.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-cp-dark-card border-2 border-cp-gold/60 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl bg-cp-dark hover:bg-cp-royal text-gray-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Mascot & Graffiti Heading */}
        <div className="text-center space-y-3">
          <div className="relative inline-block">
            <img
              src="/assets/logos/ISOTIPO.jpeg"
              alt="Dragón Staff"
              className="w-20 h-20 rounded-2xl mx-auto border-2 border-cp-gold shadow-glow-gold object-cover"
            />
            <div className="absolute -bottom-2 -right-2 bg-cp-dark p-1 rounded-lg border border-cp-gold">
              <Lock className="w-4 h-4 text-cp-gold" />
            </div>
          </div>

          <div>
            <h3 className="font-varsity text-3xl text-white tracking-wider">
              STAFF & VENTAS
            </h3>
            <p className="text-xs text-cp-gold-light uppercase font-semibold font-mono">
              Panel de Gestión de Inventario
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs text-gray-300 font-semibold block">
              PIN / Clave de Acceso Staff:
            </label>
            <div className="relative">
              <input
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(false);
                }}
                placeholder="Ingresá la clave..."
                className={`w-full bg-cp-dark border rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none transition-colors ${
                  error ? 'border-rose-500 shadow-sm' : 'border-cp-dark-border focus:border-cp-gold'
                }`}
              />
              <KeyRound className="w-4 h-4 text-gray-400 absolute right-3.5 top-3.5" />
            </div>

            {error && (
              <p className="text-xs text-rose-400 flex items-center gap-1 mt-1">
                <ShieldAlert className="w-3.5 h-3.5" /> Clave incorrecta. Probá nuevamente.
              </p>
            )}
          </div>

          <p className="text-[11px] text-gray-400 bg-cp-dark/60 p-2.5 rounded-xl border border-cp-dark-border">
            💡 <em>Clave de staff de fábrica:</em> <code className="text-cp-gold font-mono font-bold">pilchas2026</code>
          </p>

          <button
            type="submit"
            className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-cp-royal to-cp-blue hover:from-cp-gold hover:to-cp-orange hover:text-cp-dark text-white font-heading font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-street-gold transition-all"
          >
            <span>Ingresar al Panel</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

      </div>
    </div>
  );
};
