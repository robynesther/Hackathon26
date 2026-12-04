import type { ClubApplication, MemberApplication } from '../../src/lib/domain/types';
import { HttpError } from './http';

/**
 * Validación compartida de los formularios públicos. Devuelve el objeto ya
 * limpio (recortado, sin campos de más) o lanza 422 con un mensaje por campo.
 */

/** Campo trampa: invisible para personas, los bots lo rellenan. */
export const HONEYPOT_FIELD = 'fax';

export const isBot = (body: Record<string, unknown>) => {
  const v = body[HONEYPOT_FIELD];
  return typeof v === 'string' ? v.trim() !== '' : v != null;
};

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,63}$/;
const ID = /^[a-z0-9-]{1,60}$/;
const CONSENT_VERSION = /^[A-Za-z0-9._-]{1,40}$/;

class Checker {
  errors: Record<string, string> = {};

  constructor(private readonly body: Record<string, unknown>) {}

  text(name: string, opts: { min?: number; max: number; optional?: boolean; label: string }): string | undefined {
    const raw = this.body[name];
    if (raw == null || raw === '') {
      if (!opts.optional) this.errors[name] = `Falta ${opts.label}.`;
      return undefined;
    }
    if (typeof raw !== 'string') {
      this.errors[name] = `${cap(opts.label)} no es válido.`;
      return undefined;
    }
    const v = raw.trim().replace(/\s+/g, ' ');
    if (!v && !opts.optional) this.errors[name] = `Falta ${opts.label}.`;
    else if (opts.min && v.length < opts.min) this.errors[name] = `${cap(opts.label)} es demasiado corto.`;
    else if (v.length > opts.max) this.errors[name] = `${cap(opts.label)} es demasiado largo (máximo ${opts.max} caracteres).`;
    return v || undefined;
  }

  longText(name: string, opts: { max: number; label: string }): string | undefined {
    const raw = this.body[name];
    if (typeof raw !== 'string' || !raw.trim()) {
      this.errors[name] = `Falta ${opts.label}.`;
      return undefined;
    }
    const v = raw.trim();
    if (v.length > opts.max) this.errors[name] = `Recórtalo a ${opts.max} caracteres.`;
    return v;
  }

  /** `@club`, `club` o un enlace de instagram.com → usuario sin @. */
  instagram(name: string): string | undefined {
    const v = this.text(name, { max: 120, optional: true, label: 'el Instagram' });
    if (!v) return undefined;
    const m =
      v.match(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]{1,30})\/?(?:\?.*)?$/) ?? v.match(/^@?([A-Za-z0-9._]{1,30})$/);
    if (!m) this.errors[name] = 'Ese Instagram no parece válido.';
    return m?.[1];
  }

  email(name: string): string | undefined {
    const v = this.text(name, { max: 254, label: 'el correo' });
    if (v && !EMAIL.test(v)) this.errors[name] = 'Ese correo no parece válido.';
    return v?.toLowerCase();
  }

  universityId(name: string): string | undefined {
    const raw = this.body[name];
    if (typeof raw !== 'string' || !(raw === 'otra' || ID.test(raw))) {
      this.errors[name] = 'Elige tu universidad.';
      return undefined;
    }
    return raw;
  }

  ids(name: string, max: number): string[] {
    const raw = this.body[name] ?? [];
    if (!Array.isArray(raw) || raw.length > max || raw.some((x) => typeof x !== 'string' || !ID.test(x))) {
      this.errors[name] = 'La lista de clubs no es válida.';
      return [];
    }
    return [...new Set(raw as string[])];
  }

  url(name: string, label: string): string | undefined {
    const v = this.text(name, { max: 300, optional: true, label });
    if (!v) return undefined;
    try {
      const u = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
      if ((u.protocol !== 'https:' && u.protocol !== 'http:') || !u.hostname.includes('.')) throw new Error();
      return u.toString();
    } catch {
      this.errors[name] = `${cap(label)} no es una dirección válida.`;
      return undefined;
    }
  }

  intRange(name: string, min: number, max: number, label: string): number | undefined {
    const raw = this.body[name];
    if (raw == null || raw === '') return undefined;
    const n = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isInteger(n) || n < min || n > max) {
      this.errors[name] = `${cap(label)} debe ser un número entre ${min} y ${max}.`;
      return undefined;
    }
    return n;
  }

  /**
   * Consentimiento RGPD: la versión del texto aceptado es obligatoria (campo
   * oculto `consentVersion` en el formulario). Sin JS, además `consent=on`.
   */
  consentVersion(form: boolean): string | undefined {
    const raw = this.body.consentVersion;
    if ((form && this.body.consent !== 'on') || typeof raw !== 'string' || !CONSENT_VERSION.test(raw)) {
      this.errors.consent = 'Tienes que aceptar la política de privacidad.';
      return undefined;
    }
    return raw;
  }

  done(): void {
    if (Object.keys(this.errors).length) {
      throw new HttpError(400, 'validation', 'Revisa los campos marcados.', this.errors);
    }
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * `consentAt` lo fija el servidor (momento en que recibe la solicitud): es la
 * prueba que guardamos. El del cliente se ignora.
 */
export function validateMemberApplication(body: Record<string, unknown>, receivedAt: string, form = false): MemberApplication {
  const c = new Checker(body);
  const fullName = c.text('fullName', { min: 2, max: 120, label: 'tu nombre' });
  const email = c.email('email');
  const universityId = c.universityId('universityId');
  const studies = c.text('studies', { max: 120, optional: true, label: 'lo que estudias' });
  const clubIds = c.ids('clubIds', 10);
  const consentVersion = c.consentVersion(form);
  c.done();
  return {
    fullName: fullName!,
    email: email!,
    universityId: universityId!,
    ...(studies ? { studies } : {}),
    clubIds,
    consentAt: receivedAt,
    consentVersion: consentVersion!,
  };
}

export function validateClubApplication(body: Record<string, unknown>, receivedAt: string, form = false): ClubApplication {
  const c = new Checker(body);
  const clubName = c.text('clubName', { min: 2, max: 120, label: 'el nombre del club' });
  const universityId = c.universityId('universityId');
  const universityOther =
    universityId === 'otra' ? c.text('universityOther', { min: 2, max: 160, label: 'el nombre de tu universidad' }) : undefined;
  const leadName = c.text('leadName', { min: 2, max: 120, label: 'tu nombre' });
  const leadEmail = c.email('leadEmail');
  const members = c.intRange('members', 1, 10000, 'el número de miembros');
  const instagram = c.instagram('instagram');
  const website = c.url('website', 'la web');
  const pitch = c.longText('pitch', { max: 280, label: 'qué hace tu club' });
  const consentVersion = c.consentVersion(form);
  c.done();
  return {
    clubName: clubName!,
    universityId: universityId!,
    ...(universityOther ? { universityOther } : {}),
    leadName: leadName!,
    leadEmail: leadEmail!,
    ...(members !== undefined ? { members } : {}),
    ...(instagram ? { instagram } : {}),
    ...(website ? { website } : {}),
    pitch: pitch!,
    consentAt: receivedAt,
    consentVersion: consentVersion!,
  };
}
