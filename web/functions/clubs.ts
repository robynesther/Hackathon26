import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { randomUUID } from 'node:crypto';
import { db, table } from './lib/db';
import { adminRecipients, sendMail } from './lib/email';
import { publicForm } from './lib/forms';
import { handler } from './lib/http';
import { keys } from './lib/keys';
import { validateClubApplication } from './lib/validate';

/**
 * POST /clubs (público): un club pide entrar en la red → 202 { ok: true }.
 *
 * Se guarda como `pending` y se avisa a los admins por SES. Si un admin la
 * rechaza, debe poner `status = 'rejected'` y `expiresAt = rejectedExpiresAt()`
 * (functions/lib/keys.ts): DynamoDB la borra sola a los 90 días (RGPD).
 */
export const apply = handler((event) =>
  publicForm(event, 'club', async (body, form) => {
    const now = new Date().toISOString();
    const app = validateClubApplication(body, now, form);
    const id = randomUUID();

    await db.send(
      new PutCommand({
        TableName: table(),
        Item: { ...keys.clubApplication(id, 'pending', now), id, ...app, status: 'pending', createdAt: now },
        ConditionExpression: 'attribute_not_exists(pk)',
      }),
    );

    const uni = app.universityId === 'otra' ? `Otra: ${app.universityOther ?? ''}` : app.universityId;
    const lines = [
      `Club: ${app.clubName}`,
      `Universidad: ${uni}`,
      `Responsable: ${app.leadName} <${app.leadEmail}>`,
      app.members ? `Miembros: ${app.members}` : null,
      app.instagram ? `Instagram: @${app.instagram}` : null,
      app.website ? `Web: ${app.website}` : null,
      '',
      app.pitch,
      '',
      `Solicitud ${id} (CLUBAPP#${id} en la tabla).`,
    ];
    await sendMail({
      to: adminRecipients(),
      replyTo: app.leadEmail,
      subject: `Nueva solicitud de club: ${app.clubName}`,
      text: lines.filter((l) => l !== null).join('\n'),
    });
  }),
);
