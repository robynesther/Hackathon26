import { DeleteCommand, GetCommand, TransactWriteCommand } from '@aws-sdk/lib-dynamodb';
import type { SeaEvent } from '../src/lib/domain/types';
import { cancellationCodes, db, table } from './lib/db';
import { caller, handler, HttpError, json, noContent, pathParam } from './lib/http';
import { keys } from './lib/keys';

async function loadEvent(id: string): Promise<SeaEvent> {
  const res = await db.send(new GetCommand({ TableName: table(), Key: keys.eventPk(id) }));
  if (!res.Item) throw new HttpError(404, 'not_found', 'Ese evento no existe.');
  return res.Item as SeaEvent;
}

/**
 * POST /events/{id}/rsvp (con sesión): reserva plaza → 200 { eventId, status: 'going' }.
 *
 * Una transacción: crea la reserva (si no existía) y suma 1 a `taken` solo si
 * el evento está publicado, no ha terminado y queda sitio. Repetir la
 * petición no ocupa otra plaza. Sin lista de espera: lleno → 409 `full`.
 */
export const create = handler(async (event) => {
  const me = caller(event);
  const eventId = pathParam(event, 'id');
  const now = new Date().toISOString();

  try {
    await db.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Put: {
              TableName: table(),
              Item: { ...keys.rsvp(me.email, eventId), eventId, email: me.email, sub: me.sub, createdAt: now },
              ConditionExpression: 'attribute_not_exists(pk)',
            },
          },
          {
            Update: {
              TableName: table(),
              Key: keys.eventPk(eventId),
              UpdateExpression: 'SET taken = if_not_exists(taken, :zero) + :one',
              ConditionExpression:
                'attribute_exists(pk) AND #status = :published AND endsAt > :now AND (attribute_not_exists(capacity) OR taken < capacity)',
              ExpressionAttributeNames: { '#status': 'status' },
              ExpressionAttributeValues: { ':zero': 0, ':one': 1, ':published': 'published', ':now': now },
            },
          },
        ],
      }),
    );
  } catch (err) {
    const codes = cancellationCodes(err);
    if (!codes) throw err;
    if (codes[0] === 'ConditionalCheckFailed') {
      // Ya tenía plaza: respuesta idempotente.
      return json(200, { eventId, status: 'going' });
    }
    if (codes[1] === 'ConditionalCheckFailed') {
      const e = await loadEvent(eventId);
      if (e.status !== 'published' || e.endsAt <= now) {
        throw new HttpError(409, 'conflict', 'Este evento ya no admite inscripciones.');
      }
      throw new HttpError(409, 'full', 'No quedan plazas para este evento.');
    }
    throw err;
  }

  return json(200, { eventId, status: 'going' });
});

/** DELETE /events/{id}/rsvp (con sesión): libera la plaza → 204. Idempotente. */
export const remove = handler(async (event) => {
  const me = caller(event);
  const eventId = pathParam(event, 'id');
  const rsvpKey = keys.rsvp(me.email, eventId);

  try {
    await db.send(
      new TransactWriteCommand({
        TransactItems: [
          {
            Delete: {
              TableName: table(),
              Key: { pk: rsvpKey.pk, sk: rsvpKey.sk },
              ConditionExpression: 'attribute_exists(pk)',
            },
          },
          {
            Update: {
              TableName: table(),
              Key: keys.eventPk(eventId),
              UpdateExpression: 'SET taken = taken - :one',
              ConditionExpression: 'attribute_exists(pk) AND taken > :zero',
              ExpressionAttributeValues: { ':zero': 0, ':one': 1 },
            },
          },
        ],
      }),
    );
  } catch (err) {
    const codes = cancellationCodes(err);
    if (!codes) throw err;
    if (codes[0] === 'ConditionalCheckFailed') {
      // No tenía plaza: nada que liberar.
    } else if (codes[1] === 'ConditionalCheckFailed') {
      // El contador ya estaba a 0 o el evento no existe: borra solo la reserva.
      await db.send(new DeleteCommand({ TableName: table(), Key: { pk: rsvpKey.pk, sk: rsvpKey.sk } }));
    } else {
      throw err;
    }
  }

  return noContent();
});
