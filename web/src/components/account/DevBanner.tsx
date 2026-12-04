import { authMode } from '~/lib/auth';
import { account } from '~/components/join/copy';

/** Aviso de modo de prueba: solo aparece sin Cognito configurado. */
export default function DevBanner() {
  if (authMode !== 'mock') return null;
  return (
    <p className="devnote" role="note">
      {account.dev}
    </p>
  );
}
