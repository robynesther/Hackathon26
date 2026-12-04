/**
 * «Guardar club». Hoy es un enlace a /entrar?next=/clubs/<slug>: guardar
 * exige cuenta y la cuenta aún no existe.
 *
 * Contrato con la parte de cuentas (la isla no importa nada de auth para
 * no acoplarse): si `window.seaAuth` existe y tiene estas funciones, el
 * enlace se convierte en un botón que guarda y quita el club.
 *
 *   window.seaAuth = {
 *     getUser(): Promise<object | null>          // null si no hay sesión
 *     isClubSaved(clubId: string): Promise<boolean>
 *     toggleSavedClub(clubId: string): Promise<boolean>  // nuevo estado
 *   }
 *
 * Si la parte de cuentas lo publica después de que esta isla arranque,
 * basta con lanzar `window.dispatchEvent(new Event('sea:auth'))`.
 */
import { useEffect, useState } from 'react';

interface Bridge {
  getUser: () => Promise<unknown> | unknown;
  isClubSaved: (clubId: string) => Promise<boolean> | boolean;
  toggleSavedClub: (clubId: string) => Promise<boolean> | boolean;
}

function bridge(): Bridge | undefined {
  const a = (window as unknown as { seaAuth?: Partial<Bridge> }).seaAuth;
  return a && typeof a.getUser === 'function' && typeof a.isClubSaved === 'function' && typeof a.toggleSavedClub === 'function'
    ? (a as Bridge)
    : undefined;
}

interface Props {
  clubId: string;
  slug: string;
  class?: string;
}

export default function SaveClubButton({ clubId, slug, class: cls = 'btn btn--ink' }: Props) {
  const [live, setLive] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let off = false;
    const check = async () => {
      const auth = bridge();
      if (!auth) return;
      try {
        const user = await auth.getUser();
        if (off) return;
        if (!user) return setLive(false);
        const s = await auth.isClubSaved(clubId);
        if (off) return;
        setSaved(s);
        setLive(true);
      } catch {
        /* sin sesión o sin red: se queda el enlace */
      }
    };
    void check();
    window.addEventListener('sea:auth', check);
    return () => {
      off = true;
      window.removeEventListener('sea:auth', check);
    };
  }, [clubId]);

  if (!live) {
    return (
      <a className={cls} href={`/entrar?next=/clubs/${slug}`}>
        Guardar club
      </a>
    );
  }

  const toggle = async () => {
    const auth = bridge();
    if (!auth || busy) return;
    setBusy(true);
    setError(false);
    try {
      setSaved(await auth.toggleSavedClub(clubId));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className={cls} aria-pressed={saved} aria-busy={busy || undefined} onClick={toggle}>
        {saved ? 'Guardado' : 'Guardar club'}
      </button>
      {error && (
        <span className="small" role="alert">
          No se ha podido guardar. Prueba otra vez.
        </span>
      )}
    </>
  );
}
