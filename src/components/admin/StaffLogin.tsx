import React, { useState } from 'react';
import { useAuth, type LoginResult } from '../../context/AuthContext';
import { CloseButton, Overlay } from '../ui/Overlay';

const ERRORS: Record<Exclude<LoginResult, 'ok'>, string> = {
  datos_incorrectos: 'El email o la clave no coinciden.',
  sin_permiso: 'Esta cuenta no es del equipo.',
  sin_conexion: 'No se pudo conectar. Probá de nuevo.',
  sin_configurar: 'Falta conectar la base de datos (ver README).',
};

const Form: React.FC<{ onSuccess: () => void }> = ({ onSuccess }) => {
  const { loginAdmin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const result = await loginAdmin(email, password);
    setBusy(false);
    if (result === 'ok') onSuccess();
    else setError(ERRORS[result]);
  };

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col justify-center gap-5 px-6 pb-16 md:px-10">
      <h2 className="shout text-[clamp(4rem,9vw,6.5rem)] text-court">El vestuario</h2>
      <p className="text-lg">Entrada del equipo: stock, pedidos y promos.</p>
      <label className="font-bold">
        Email
        <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="field mt-1 font-normal" />
      </label>
      <label className="font-bold">
        Clave
        <input type="password" required autoComplete="current-password" value={password} aria-invalid={!!error} onChange={(e) => { setPassword(e.target.value); setError(null); }} className="field mt-1 font-normal" />
      </label>
      {error && <p role="alert" className="bg-flame px-4 py-3 font-bold text-white">{error}</p>}
      <button type="submit" disabled={busy} className="btn btn-blue self-start">{busy ? 'Entrando…' : 'Entrar'}</button>
    </form>
  );
};

export const StaffLogin: React.FC<{ open: boolean; onClose: () => void; onSuccess: () => void }> = ({ open, onClose, onSuccess }) => (
  <Overlay open={open} onClose={onClose} label="Acceso del equipo" from="right" className="flex w-full max-w-xl flex-col">
    <div className="flex justify-end p-3 md:p-4"><CloseButton onClick={onClose} /></div>
    <Form onSuccess={onSuccess} />
  </Overlay>
);
