import React, { useEffect, useRef } from 'react';

/** Corre un cambio y avisa si la base no lo tomó, en vez de dar por hecho que salió bien. */
export type Attempt = (change: () => Promise<unknown>, done: string) => Promise<boolean>;

export interface Question {
  title: string;
  text: string;
  yes: string;
  onYes: () => void;
}
export type Ask = (q: Question) => void;

export const Confirm: React.FC<{ q: Question | null; onClose: () => void }> = ({ q, onClose }) => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (q) ref.current?.showModal();
    else ref.current?.close();
  }, [q]);
  return (
    <dialog ref={ref} onClose={onClose} className="on-light m-auto w-[min(92vw,30rem)] bg-cream-light p-7 text-night backdrop:bg-night/75">
      {q && (
        <>
          <h2 className="shout text-5xl text-court">{q.title}</h2>
          <p className="mt-4 text-lg leading-snug">{q.text}</p>
          <div className="mt-7 flex flex-wrap gap-5">
            <button type="button" className="btn btn-line" onClick={onClose}>Cancelar</button>
            <button type="button" className="btn btn-danger" onClick={() => { q.onYes(); onClose(); }}>{q.yes}</button>
          </div>
        </>
      )}
    </dialog>
  );
};

/** Opciones excluyentes en una sola tira; el color dice el estado. */
export function Strip<T extends string>({ label, value, options, onChange, disabled }: { label: string; value: T; options: { id: T; label: string; on: string }[]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div role="group" aria-label={label} className="inline-flex w-full border-2 border-night sm:w-auto">
      {options.map((o) => (
        <button key={o.id} type="button" disabled={disabled} aria-pressed={value === o.id} onClick={() => value !== o.id && onChange(o.id)} className={`min-h-[2.6rem] flex-1 whitespace-nowrap px-3 text-sm font-bold ${value === o.id ? o.on : 'bg-white hover:bg-cream'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Head: React.FC<{ title: string; children?: React.ReactNode }> = ({ title, children }) => (
  <div className="flex flex-wrap items-end justify-between gap-5">
    <h1 className="shout text-[clamp(3.6rem,8vw,7rem)] text-court">{title}</h1>
    {children}
  </div>
);
