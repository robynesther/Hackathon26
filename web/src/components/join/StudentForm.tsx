import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { MemberApplication } from '~/lib/domain/types';
import { ApiError, CONSENT_VERSION, getApi } from '~/lib/api';
import { AuthError, getAuth } from '~/lib/auth';
import { relayout } from '~/lib/grid';
import { join as J } from './copy';
import { Arrow, Consent, ErrorSummary, Field, Honeypot, SubmitButton } from './ui';
import { validateStudent, type Errors, type StudentField, type StudentValues } from './validate';
import type { ClubOption, UniOption } from './types';
import NetError, { type NetKind } from './NetError';

interface Props {
  values: StudentValues;
  onChange: (v: StudentValues) => void;
  universities: UniOption[];
  clubs: ClubOption[];
  action: string;
  hydrated: boolean;
  onDone: (email: string) => void;
}

const ORDER: StudentField[] = ['fullName', 'email', 'universityId', 'consent'];
const fid = (f: StudentField) => `s-${f}`;

export default function StudentForm({ values: v, onChange, universities, clubs, action, hydrated, onDone }: Props) {
  const [errors, setErrors] = useState<Errors<StudentField>>({});
  const [summary, setSummary] = useState(false);
  const [busy, setBusy] = useState(false);
  const [net, setNet] = useState<NetKind | null>(null);
  const [hp, setHp] = useState('');
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(relayout, [errors, summary, net]);

  const set = <K extends keyof StudentValues>(k: K, val: StudentValues[K]) => {
    const next = { ...v, [k]: val };
    onChange(next);
    // Un error ya visible se corrige en cuanto el dato vale.
    if (k in errors) setErrors((e) => ({ ...e, [k]: validateStudent(next)[k as StudentField] }));
  };

  const toggleClub = (id: string, on: boolean) => {
    const ids = on ? [...v.clubIds, id] : v.clubIds.filter((x) => x !== id);
    onChange({ ...v, clubIds: ids, unsure: on ? false : v.unsure });
  };

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (busy) return;
    const errs = validateStudent(v);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setSummary(true);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setSummary(false);
    const email = v.email.trim().toLowerCase();
    if (hp) return onDone(email); // bot: fingimos que todo fue bien
    setBusy(true);
    setNet(null);
    const app: MemberApplication = {
      fullName: v.fullName.trim(),
      email,
      universityId: v.universityId,
      studies: v.studies.trim() || undefined,
      clubIds: v.unsure ? [] : v.clubIds,
      consentAt: new Date().toISOString(),
      consentVersion: CONSENT_VERSION,
    };
    try {
      await getApi().submitMember(app);
      await (await getAuth()).signUp(app);
      onDone(email);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'validation' && err.fields) {
        const mapped: Errors<StudentField> = {};
        for (const f of ORDER) if (err.fields[f]) mapped[f] = err.fields[f];
        if (Object.keys(mapped).length) {
          setErrors(mapped);
          setSummary(true);
          requestAnimationFrame(() => summaryRef.current?.focus());
          return;
        }
      }
      setNet(netKind(err));
    } finally {
      setBusy(false);
    }
  }

  const items = summary ? ORDER.filter((f) => errors[f]).map((f) => ({ id: fid(f), message: errors[f]! })) : [];

  return (
    <form className="jf" method="post" action={action} noValidate={hydrated} onSubmit={submit} aria-labelledby="s-h">
      <h2 className="vh" id="s-h">
        {J.studentH}
      </h2>
      <ErrorSummary items={items} ref={summaryRef} />

      <div className="jf__row">
        <Field id={fid('fullName')} label={J.fullName} error={errors.fullName}>
          {(a) => (
            <input {...a} className="input" name="fullName" type="text" autoComplete="name" required value={v.fullName} onChange={(e) => set('fullName', e.currentTarget.value)} />
          )}
        </Field>
        <Field id={fid('email')} label={J.email} hint={J.emailHint} error={errors.email}>
          {(a) => (
            <input
              {...a}
              className="input"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="off"
              spellCheck={false}
              required
              value={v.email}
              onChange={(e) => set('email', e.currentTarget.value)}
            />
          )}
        </Field>
      </div>

      <div className="jf__row">
        <Field id={fid('universityId')} label={J.university} error={errors.universityId}>
          {(a) => (
            <select {...a} className="select" name="universityId" required value={v.universityId} onChange={(e) => set('universityId', e.currentTarget.value)}>
              <option value="">{J.universityPick}</option>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
              <option value="otra">{J.universityOther}</option>
            </select>
          )}
        </Field>
        <Field id="s-studies" label={J.studies} optional hint={J.studiesHint}>
          {(a) => <input {...a} className="input" name="studies" type="text" autoComplete="off" value={v.studies} onChange={(e) => set('studies', e.currentTarget.value)} />}
        </Field>
      </div>

      <fieldset className="jf__clubs" aria-describedby="s-clubs-hint">
        <legend className="field__label">
          {J.clubs} <span className="field__opt">{J.optional}</span>
        </legend>
        <p className="field__hint" id="s-clubs-hint">
          {J.clubsHint}
        </p>
        <div className="jf__checks">
          {clubs.map((c) => (
            <label className="check" key={c.id}>
              <input type="checkbox" name="clubIds" value={c.id} checked={v.clubIds.includes(c.id)} onChange={(e) => toggleClub(c.id, e.currentTarget.checked)} />
              <span className="check__box" aria-hidden="true" />
              <span className="check__text">
                <b>{c.name}</b>
                <span className="small muted">{c.uni}</span>
              </span>
            </label>
          ))}
          <label className="check">
            <input
              type="checkbox"
              name="clubsUnsure"
              checked={v.unsure}
              onChange={(e) => onChange({ ...v, unsure: e.currentTarget.checked, clubIds: e.currentTarget.checked ? [] : v.clubIds })}
            />
            <span className="check__box" aria-hidden="true" />
            <span className="check__text">
              <b>{J.clubsUnsure}</b>
              <span className="small muted">{J.clubsUnsureHint}</span>
            </span>
          </label>
        </div>
      </fieldset>

      <Consent id={fid('consent')} checked={v.consent} error={errors.consent} onChange={(c) => set('consent', c)} />
      <input type="hidden" name="consentVersion" value={CONSENT_VERSION} />
      <Honeypot value={hp} onChange={setHp} />

      {net && <NetError kind={net} onRetry={() => void submit()} busy={busy} />}

      <div className="jf__submit">
        <SubmitButton busy={busy}>
          {J.submitStudent} <Arrow />
        </SubmitButton>
        <p className="small">
          ¿Ya tienes cuenta? <a href="/entrar">Entra</a>.
        </p>
      </div>
    </form>
  );
}

export function netKind(err: unknown): NetKind {
  if (err instanceof ApiError) return err.code === 'network' ? 'network' : err.code === 'rate_limited' ? 'rate' : 'server';
  if (err instanceof AuthError) return err.code === 'network' ? 'network' : err.code === 'too_many' ? 'rate' : 'server';
  return 'network';
}
