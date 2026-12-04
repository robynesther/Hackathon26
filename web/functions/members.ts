import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import { randomUUID } from 'node:crypto';
import { db, isConditionFailed, table } from './lib/db';
import { publicForm } from './lib/forms';
import { handler, HttpError } from './lib/http';
import { keys } from './lib/keys';
import { validateMemberApplication } from './lib/validate';

/**
 * POST /members (público): solicitud para entrar en SEA → 202 { ok: true }.
 *
 * Guarda el socio en `pending_email`; pasa a `active` la primera vez que
 * entra con el código de Cognito (GET /me). Responde igual exista o no el
 * correo, para no revelar quién es socio.
 */
export const create = handler((event) =>
  publicForm(event, 'member', async (body, form) => {
    const now = new Date().toISOString();
    const app = validateMemberApplication(body, now, form);

    if (app.universityId !== 'otra') {
      const uni = await db.send(new GetCommand({ TableName: table(), Key: keys.universityPk(app.universityId) }));
      if (!uni.Item) {
        throw new HttpError(400, 'validation', 'Revisa los campos marcados.', { universityId: 'Esa universidad no está en la lista.' });
      }
    }

    try {
      await db.send(
        new PutCommand({
          TableName: table(),
          Item: {
            ...keys.member(app.email, 'pending_email', now),
            id: randomUUID(),
            fullName: app.fullName,
            email: app.email,
            universityId: app.universityId,
            ...(app.studies ? { studies: app.studies } : {}),
            clubIds: app.clubIds,
            status: 'pending_email',
            consentAt: app.consentAt,
            consentVersion: app.consentVersion,
            createdAt: now,
          },
          ConditionExpression: 'attribute_not_exists(pk)',
        }),
      );
    } catch (err) {
      // Ya existe: no se toca nada y se responde lo mismo.
      if (!isConditionFailed(err)) throw err;
    }
  }),
);
