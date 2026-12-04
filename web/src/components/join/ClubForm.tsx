import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ClubApplication } from '~/lib/domain/types';
import { ApiError, CONSENT_VERSION, getApi } from '~/lib/api';
import { relayout } from '~/lib/grid';
import { join as J } from './copy';
import { Arrow, Consent, ErrorSummary, Field, Honeypot, SubmitButton } from './ui';
import { PITCH_MAX, instagramHandle, normalizeUrl, validateClub, type ClubField, type ClubValues, type Errors } from './validate';
import type { UniOption } from './types';
import NetError, { type NetKind } from './NetError';
import { netKind } from './StudentForm';

interface Props {
  values: ClubValues;
  onChange: (v: ClubValues) => void;
  universities: UniOption[];
  action: string;
  hydrated: boolean;
  onDone: (email: string) => void;
  /** Prefijo de ids: la copia sin JS de /unirme lleva otro para no repetirlos. */
  idPrefix?: string;
}

const ORDER: ClubField[] = ['clubName', 'universityId', 'universityOther', 'leadName', 'leadEmail', 'members', 'instagram', 'website', 'pitch', 'consent'];

export default function ClubForm({ values: v, onChange, universities, action, hydrated, onDone, idPrefix = 'c' }: Props) {
  const fid = (f: ClubField) => `${idPrefix}-${f}`;
  const [errors, setErrors] = useState<Errors<ClubField>>({});
  const [summary, setSummary] = useState(false);
  const [busy, setBusy] = useState(false);
  const [net, setNet] = useState<NetKind | null>(null);
  const [hp, setHp] = useState('');
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(relayout, [errors, summary, net, v.universityId === 'otra']);

  const set = <K extends keyof ClubValues>(k: K, val: ClubValues[K]) => {
    const next = { ...v, [k]: val };
    onChange(next);
    if (k in errors) setErrors((e) => ({ ...e, [k]: validateClub(next)[k as ClubField] }));
  };

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (busy) return;
    const errs = validateClub(v);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setSummary(true);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setSummary(false);
    const email = v.leadEmail.trim().toLowerCase();
    if (hp) return onDone(email);
    setBusy(true);
    setNet(null);
    const members = v.members.trim() ? Number(v.members.trim()) : undefined;
    const app: ClubApplication = {
      clubName: v.clubName.trim(),
      universityId: v.universityId,
      universityOther: v.universityId === 'otra' ? v.universityOther.trim() : undefined,
      leadName: v.leadName.trim(),
      leadEmail: email,
      members,
      instagram: v.instagram.trim() ? (instagramHandle(v.instagram) ?? undefined) : undefined,
      website: v.website.trim() ? (normalizeUrl(v.website) ?? undefined) : undefined,
      pitch: v.pitch.trim(),
      consentAt: new Date().toISOString(),
      consentVersion: CONSENT_VERSION,
    };
    try {
      await getApi().submitClub(app);
      onDone(email);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'validation' && err.fields) {
        const mapped: Errors<ClubField> = {};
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
  const left = PITCH_MAX - v.pitch.trim().length;
  const hId = `${idPrefix}-h`;

  return (
    <form className="jf" method="post" action={action} noValidate={hydrated} onSubmit={submit} aria-labelledby={hId}>
      <h2 className="vh" id={hId}>
        {J.clubH}
      </h2>
      <p className="small muted jf__lead">{J.clubLead}</p>
      <ErrorSummary items={items} ref={summaryRef} />

      <div className="jf__row">
        <Field id={fid('clubName')} label={J.clubName} error={errors.clubName}>
          {(a) => <input {...a} className="input" name="clubName" type="text" autoComplete="organization" required value={v.clubName} onChange={(e) => set('clubName', e.currentTarget.value)} />}
        </Field>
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
      </div>

      {(v.universityId === 'otra' || !hydrated) && (
        <Field id={fid('universityOther')} label={J.clubUniOther} optional={!hydrated} error={errors.universityOther}>
          {(a) => <input {...a} className="input" name="universityOther" type="text" value={v.universityOther} onChange={(e) => set('universityOther', e.currentTarget.value)} />}
        </Field>
      )}

      <div className="jf__row">
        <Field id={fid('leadName')} label={J.leadName} error={errors.leadName}>
          {(a) => <input {...a} className="input" name="leadName" type="text" autoComplete="name" required value={v.leadName} onChange={(e) => set('leadName', e.currentTarget.value)} />}
        </Field>
        <Field id={fid('leadEmail')} label={J.leadEmail} hint={J.leadEmailHint} error={errors.leadEmail}>
          {(a) => (
            <input
              {...a}
              className="input"
              name="leadEmail"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="off"
              spellCheck={false}
              required
              value={v.leadEmail}
              onChange={(e) => set('leadEmail', e.currentTarget.value)}
            />
          )}
        </Field>
      </div>

      <div className="jf__row jf__row--3">
        <Field id={fid('members')} label={J.members} optional hint={J.membersHint} error={errors.members}>
          {(a) => <input {...a} className="input" name="members" type="text" inputMode="numeric" value={v.members} onChange={(e) => set('members', e.currentTarget.value)} />}
        </Field>
        <Field id={fid('instagram')} label={J.instagram} optional hint={J.instagramHint} error={errors.instagram}>
          {(a) => <input {...a} className="input" name="instagram" type="text" autoCapitalize="off" spellCheck={false} value={v.instagram} onChange={(e) => set('instagram', e.currentTarget.value)} />}
        </Field>
        <Field id={fid('website')} label={J.website} optional error={errors.website}>
          {(a) => <input {...a} className="input" name="website" type="url" inputMode="url" autoCapitalize="off" spellCheck={false} value={v.website} onChange={(e) => set('website', e.currentTarget.value)} />}
        </Field>
      </div>

      <Field
        id={fid('pitch')}
        label={J.pitch}
        hint={J.pitchHint}
        error={errors.pitch}
        extra={{
          id: `${idPrefix}-pitch-count`,
          node: (
            <span className={`counter${left < 0 ? ' is-over' : ''}`} aria-live={left <= 20 ? 'polite' : 'off'}>
              {left >= 0 ? `${left} de ${PITCH_MAX} libres` : `${-left} de más`}
            </span>
          ),
        }}
      >
        {(a) => <textarea {...a} className="input textarea" name="pitch" rows={4} required value={v.pitch} onChange={(e) => set('pitch', e.currentTarget.value)} />}
      </Field>

      <Consent id={fid('consent')} checked={v.consent} error={errors.consent} onChange={(c) => set('consent', c)} />
      <input type="hidden" name="consentVersion" value={CONSENT_VERSION} />
      <Honeypot value={hp} onChange={setHp} />

      {net && <NetError kind={net} onRetry={() => void submit()} busy={busy} />}

      <div className="jf__submit">
        <SubmitButton busy={busy}>
          {J.submitClub} <Arrow />
        </SubmitButton>
      </div>
    </form>
  );
}
