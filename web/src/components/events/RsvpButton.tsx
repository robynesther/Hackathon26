/**
 * «Apuntarme» de la página de un evento.
 *
 * Sin sesión (o sin JS) es un enlace a `/entrar?next=/eventos/<slug>`.
 * La parte de cuentas puede conectar el RSVP sin tocar este archivo:
 * basta con publicar en `window.seaAuth` un objeto con esta forma
 * (`SeaAuthBridge`) antes de que hidrate la isla (o disparar el evento
 * `sea:auth` en `window` cuando esté listo):
 *
 *   window.seaAuth = {
 *     isSignedIn: async () => true,
 *     isGoing: async (eventId) => false,        // opcional
 *     rsvp: async (eventId) => ({ ok: true }),  // apunta y devuelve el resultado
 *   };
 */
import { useEffect, useState } from 'react';
import { evCopy } from './copy';

export interface SeaAuthBridge {
  isSignedIn(): Promise<boolean> | boolean;
  isGoing?(eventId: string): Promise<boolean> | boolean;
  rsvp(eventId: string): Promise<{ ok: boolean; message?: string }>;
}

interface Props {
  eventId: string;
  slug: string;
  /** Sin plazas: el botón se ve desactivado y no hace nada. */
  full?: boolean;
}

type State = 'guest' | 'ready' | 'busy' | 'going' | 'error';

const bridge = () => (window as Window & { seaAuth?: SeaAuthBridge }).seaAuth;

export default function RsvpButton({ eventId, slug, full }: Props) {
  const [state, setState] = useState<State>('guest');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let live = true;
    const check = async () => {
      const auth = bridge();
      if (!auth || !(await auth.isSignedIn())) return;
      const going = (await auth.isGoing?.(eventId)) ?? false;
      if (live) setState(going ? 'going' : 'ready');
    };
    void check();
    addEventListener('sea:auth', check);
    return () => {
      live = false;
      removeEventListener('sea:auth', check);
    };
  }, [eventId]);

  if (full) {
    return (
      <button type="button" className="btn btn--block" disabled>
        Completo
      </button>
    );
  }

  if (state === 'guest') {
    return (
      <a className="btn btn--red btn--block" href={`/entrar?next=/eventos/${slug}`}>
        {evCopy.join} <span aria-hidden="true">→</span>
      </a>
    );
  }

  const go = async () => {
    const auth = bridge();
    if (!auth || state === 'busy' || state === 'going') return;
    setState('busy');
    try {
      const r = await auth.rsvp(eventId);
      setState(r.ok ? 'going' : 'error');
      setMsg(r.ok ? '' : r.message ?? evCopy.joinError);
    } catch {
      setState('error');
      setMsg(evCopy.joinError);
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn btn--red btn--block"
        onClick={go}
        aria-busy={state === 'busy'}
        aria-disabled={state === 'going' || undefined}
      >
        {state === 'going' ? `✓ ${evCopy.joined}` : state === 'busy' ? evCopy.joining : evCopy.join}
      </button>
      <p className="small" role="status">
        {msg}
      </p>
    </>
  );
}
