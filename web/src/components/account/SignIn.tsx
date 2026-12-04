/**
 * /entrar: email → código de 6 cifras → `?next=` (o /mi-sea).
 * Los mensajes nunca dicen si el email tiene cuenta.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { getAuth, safeNext, type AuthUser } from '~/lib/auth';
import { relayout } from '~/lib/grid';
import { account as A, errors as E } from '~/components/join/copy';
import { Arrow, Field, SubmitButton, place } from '~/components/join/ui';
import CodeStep, { authMessage } from './CodeStep';
import '~/lib/auth/global';
import '~/components/join/join.css';

type Phase = { name: 'email' } | { name: 'code'; email: string } | { name: 'signed'; user: AuthUser };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function SignIn() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>({ name: 'email' });
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [next, setNext] = useState('/mi-sea');
  const moved = useRef(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setNext(safeNext(new URLSearchParams(location.search).get('next')));
    let off = false;
    void getAuth()
      .then((a) => a.currentUser())
      .then((u) => {
        if (!off && u) setPhase({ name: 'signed', user: u });
      })
      .catch(() => undefined);
    return () => {
      off = true;
    };
  }, []);

  useEffect(relayout, [phase, error]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const t = email.trim();
    const err = !t ? E.email : !EMAIL.test(t) ? E.emailBad : undefined;
    if (err) {
      setError(err);
      input.current?.focus();
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await (await getAuth()).startSignIn(t);
      moved.current = true;
      setPhase({ name: 'code', email: t.toLowerCase() });
    } catch (x) {
      setError(authMessage(x));
      input.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await (await getAuth()).signOut();
    setPhase({ name: 'email' });
  }

  const anim = (dir: number) => ({
    initial: moved.current && !reduce ? { opacity: 0, x: dir * 20 } : false,
    animate: { opacity: 1, x: 0 },
    transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] as const },
  });

  return (
    <div className="blk snap signin gi" style={place({ x: '8/16', y: '1/2', x12: '6/13', y12: '1/2' })}>
      {phase.name === 'signed' ? (
        <div className="code">
          <h2 className="h4">{A.already(phase.user.email)}</h2>
          <div className="code__actions">
            <a className="btn btn--red" href={next}>
              {next === '/mi-sea' ? 'Ir a Mi SEA' : 'Seguir'} <Arrow />
            </a>
            <button type="button" className="btn btn--sm code__resend" onClick={signOut}>
              {A.signOut}
            </button>
          </div>
        </div>
      ) : phase.name === 'email' ? (
        <motion.form key="email" className="code" onSubmit={send} noValidate {...anim(-1)}>
          <h2 className="vh">{A.email}</h2>
          <Field id="in-email" label={A.email} error={error}>
            {(a) => (
              <input
                {...a}
                ref={input}
                className="input"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="off"
                spellCheck={false}
                enterKeyHint="send"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.currentTarget.value);
                  if (error) setError(undefined);
                }}
              />
            )}
          </Field>
          <SubmitButton busy={busy}>
            {A.sendCode} <Arrow />
          </SubmitButton>
          <p className="small signin__join">
            {A.noAccount} <a href="/unirme">{A.join}</a>.
          </p>
        </motion.form>
      ) : (
        <motion.div key="code" className="code" {...anim(1)}>
          <p className="lead" role="status">
            {A.codeSentTo(phase.email)}
          </p>
          <CodeStep idPrefix="in" submitLabel={A.enter} onDone={() => location.assign(next)} />
          <button
            type="button"
            className="linkbtn small"
            onClick={() => {
              setPhase({ name: 'email' });
              requestAnimationFrame(() => input.current?.focus());
            }}
          >
            {A.otherEmail}
          </button>
        </motion.div>
      )}
    </div>
  );
}
