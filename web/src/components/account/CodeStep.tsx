/**
 * Paso del código de 6 cifras: lo usan /entrar y la activación tras unirse.
 * Un solo campo (autocompletado de un solo uso, teclado numérico, se puede
 * pegar), reenvío con espera y errores que no revelan si existe la cuenta.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AuthError, getAuth, type AuthUser } from '~/lib/auth';
import { account as A } from '~/components/join/copy';
import { Field, SubmitButton, Arrow } from '~/components/join/ui';
import { relayout } from '~/lib/grid';
import DevBanner from './DevBanner';

const COOLDOWN = 30;

interface Props {
  idPrefix: string;
  submitLabel: string;
  onDone: (user: AuthUser) => void;
  /** Llevar el foco al campo al aparecer (no si la pantalla lo da a su titular). */
  autoFocus?: boolean;
}

export function authMessage(e: unknown): string {
  const code = e instanceof AuthError ? e.code : 'unknown';
  switch (code) {
    case 'bad_code':
      return A.badCode;
    case 'expired_code':
      return A.expired;
    case 'no_pending':
      return A.noPending;
    case 'too_many':
      return A.tooMany;
    case 'network':
      return A.network;
    default:
      return typeof navigator !== 'undefined' && !navigator.onLine ? A.network : A.unknown;
  }
}

export default function CodeStep({ idPrefix, submitLabel, onDone, autoFocus = true }: Props) {
  const id = `${idPrefix}-code`;
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(COOLDOWN);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, [autoFocus]);

  useEffect(relayout, [error, info]);

  async function confirm(value: string) {
    if (busy) return;
    if (!value) return fail(A.codeEmpty);
    if (value.length < 6) return fail(A.codeShort);
    setBusy(true);
    setError(undefined);
    setInfo('');
    try {
      const r = await (await getAuth()).confirmCode(value);
      if (r.done) return onDone(r.user);
      setCode('');
      setInfo(A.newCodeSent);
      setWait(COOLDOWN);
      input.current?.focus();
    } catch (e) {
      const c = e instanceof AuthError ? e.code : 'unknown';
      if (c === 'expired_code' || c === 'no_pending') setWait(0);
      fail(authMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function fail(msg: string) {
    setError(msg);
    input.current?.focus();
  }

  async function resend() {
    if (wait > 0) return;
    setError(undefined);
    setInfo('');
    setWait(COOLDOWN);
    try {
      await (await getAuth()).resendCode();
      setInfo(A.resent);
    } catch (e) {
      setWait(0);
      setError(authMessage(e));
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void confirm(code);
  }

  return (
    <form className="code" onSubmit={onSubmit} noValidate>
      <DevBanner />
      <Field id={id} label={A.code} hint={A.codeHint} error={error}>
        {(aria) => (
          <input
            {...aria}
            ref={input}
            className="input code__input"
            name="code"
            type="text"
            autoComplete="one-time-code"
            inputMode="numeric"
            pattern="[0-9]*"
            enterKeyHint="go"
            spellCheck={false}
            value={code}
            onChange={(e) => {
              const digits = e.currentTarget.value.replace(/\D/g, '').slice(0, 6);
              const jumped = digits.length - code.length > 1;
              setCode(digits);
              if (error) setError(undefined);
              // Pegado o autocompletado: entra sin pulsar el botón.
              if (jumped && digits.length === 6) void confirm(digits);
            }}
          />
        )}
      </Field>
      <div className="code__actions">
        <SubmitButton busy={busy}>
          {submitLabel} <Arrow />
        </SubmitButton>
        <button type="button" className="btn btn--sm code__resend" disabled={wait > 0} onClick={resend}>
          {wait > 0 ? A.resendIn(wait) : A.resend}
        </button>
      </div>
      <p className="small muted" role="status">
        {info || A.noMail}
      </p>
    </form>
  );
}
