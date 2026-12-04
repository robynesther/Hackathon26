/**
 * Envío de avisos por Amazon SES (API v2).
 *
 * `@aws-sdk/client-sesv2` no está en package.json: se carga en tiempo de
 * ejecución desde el AWS SDK v3 que trae el runtime de Lambda (Node 22). El
 * especificador va en una variable para que esbuild no intente empaquetarlo.
 * Si algún día se instala (`npm i @aws-sdk/client-sesv2`), se puede cambiar
 * por un import normal.
 */

interface SesV2Module {
  SESv2Client: new (cfg: Record<string, unknown>) => { send(cmd: unknown): Promise<unknown> };
  SendEmailCommand: new (input: Record<string, unknown>) => unknown;
}

const SES_PKG = '@aws-sdk/client-sesv2';
let ses: Promise<{ mod: SesV2Module; client: InstanceType<SesV2Module['SESv2Client']> }> | undefined;

function sesClient() {
  ses ??= (import(SES_PKG) as Promise<SesV2Module>).then((mod) => ({ mod, client: new mod.SESv2Client({ region: process.env.SEA_SES_REGION || undefined }) }));
  return ses;
}

export interface Mail {
  to: string[];
  subject: string;
  text: string;
  replyTo?: string;
}

/** Remitente y destinatarios de avisos: `SEA_EMAIL_FROM`, `SEA_ADMIN_EMAILS` (separados por comas). */
export function adminRecipients(): string[] {
  return (process.env.SEA_ADMIN_EMAILS ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Manda un correo de texto plano. Devuelve `false` (y deja log) si no hay
 * configuración o SES falla: un aviso perdido no debe romper la solicitud.
 */
export async function sendMail(mail: Mail): Promise<boolean> {
  const from = process.env.SEA_EMAIL_FROM;
  if (!from || mail.to.length === 0) {
    console.warn(JSON.stringify({ msg: 'email_skipped', reason: !from ? 'no SEA_EMAIL_FROM' : 'no recipients' }));
    return false;
  }
  try {
    const { mod, client } = await sesClient();
    await client.send(
      new mod.SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: mail.to },
        ReplyToAddresses: mail.replyTo ? [mail.replyTo] : undefined,
        ConfigurationSetName: process.env.SEA_EMAIL_CONFIG_SET || undefined,
        Content: {
          Simple: {
            Subject: { Data: mail.subject, Charset: 'UTF-8' },
            Body: { Text: { Data: mail.text, Charset: 'UTF-8' } },
          },
        },
      }),
    );
    return true;
  } catch (err) {
    console.error(JSON.stringify({ msg: 'email_failed', err: String(err) }));
    return false;
  }
}
