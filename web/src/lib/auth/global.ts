import { authMode, getAuth } from './index';
import { getApi } from '~/lib/api';

/**
 * Instala `window.seaAuth` para las islas que no son de cuenta (apuntarse a
 * un evento, guardar un club), sin que tengan que importar Amplify:
 *
 *   if (!(await window.seaAuth?.isSignedIn())) location.href = '/entrar?next=' + encodeURIComponent(location.pathname);
 *
 * y `window.addEventListener('sea:auth', …)` para enterarse de entradas y
 * salidas. Importar este módulo es suficiente; al instalarse emite `sea:auth`
 * por si alguna isla arrancó antes.
 */
export function installSeaAuth(): void {
  if (typeof window === 'undefined' || window.seaAuth) return;
  const user = async () => {
    try {
      return await (await getAuth()).currentUser();
    } catch {
      return null;
    }
  };
  const me = () => getApi().getMe();

  window.seaAuth = {
    mode: authMode,
    isSignedIn: async () => (await user()) !== null,
    getUser: user,
    isClubSaved: async (clubId) => (await me()).savedClubIds.includes(clubId),
    async toggleSavedClub(clubId) {
      const saved = (await me()).savedClubIds.includes(clubId);
      if (saved) await getApi().unsaveClub(clubId);
      else await getApi().saveClub(clubId);
      return !saved;
    },
    isGoing: async (eventId) => (await me()).rsvpEventIds.includes(eventId),
    rsvp: async (eventId) => (await getApi().rsvp(eventId)).status,
    cancelRsvp: (eventId) => getApi().cancelRsvp(eventId),
  };
  window.dispatchEvent(new CustomEvent('sea:auth', { detail: { signedIn: false } }));
}

installSeaAuth();
