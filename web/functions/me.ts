import { DeleteCommand, GetCommand, PutCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { randomUUID } from 'node:crypto';
import type { Club, Member } from '../src/lib/domain/types';
import { db, isConditionFailed, table } from './lib/db';
import { caller, handler, HttpError, json, noContent, pathParam, type Caller } from './lib/http';
import { keys, stripKeys } from './lib/keys';

/** El perfil (`PROFILE`) de quien llama; lo crea si tiene cuenta pero no solicitud. */
async function ensureProfile(me: Caller, profile: Record<string, unknown> | undefined): Promise<Record<string, unknown>> {
  const now = new Date().toISOString();

  if (!profile) {
    const item = {
      ...keys.member(me.email, 'active', now),
      id: randomUUID(),
      fullName: me.name ?? me.email.split('@')[0]!,
      email: me.email,
      universityId: 'otra',
      clubIds: [],
      status: 'active',
      createdAt: now,
      activatedAt: now,
      cognitoSub: me.sub,
    };
    try {
      await db.send(new PutCommand({ TableName: table(), Item: item, ConditionExpression: 'attribute_not_exists(pk)' }));
      return item;
    } catch (err) {
      if (!isConditionFailed(err)) throw err;
      // Otra petición lo creó a la vez: se lee el que quedó.
      const res = await db.send(new GetCommand({ TableName: table(), Key: { pk: item.pk, sk: item.sk } }));
      return res.Item ?? item;
    }
  }

  // Entrar con el código de Cognito prueba el correo: pending_email → active.
  if (profile.status === 'pending_email') {
    try {
      await db.send(
        new UpdateCommand({
          TableName: table(),
          Key: { pk: profile.pk, sk: profile.sk },
          UpdateExpression: 'SET #status = :active, gsi1pk = :gsi, activatedAt = :now, cognitoSub = :sub',
          ConditionExpression: '#status = :pending',
          ExpressionAttributeNames: { '#status': 'status' },
          ExpressionAttributeValues: {
            ':active': 'active',
            ':pending': 'pending_email',
            ':gsi': 'MEMBERS#active',
            ':now': now,
            ':sub': me.sub,
          },
        }),
      );
      return { ...profile, status: 'active' };
    } catch (err) {
      if (!isConditionFailed(err)) throw err;
    }
  }
  return profile;
}

/**
 * GET /me (con sesión) → 200 Member
 * `{ id, fullName, email, universityId, clubIds, savedClubIds, rsvpEventIds, status }`.
 */
export const get = handler(async (event) => {
  const me = caller(event);
  const items: Record<string, unknown>[] = [];
  let start: Record<string, unknown> | undefined;
  do {
    const res = await db.send(
      new QueryCommand({
        TableName: table(),
        KeyConditionExpression: 'pk = :pk',
        ExpressionAttributeValues: { ':pk': keys.memberPk(me.email) },
        ExclusiveStartKey: start,
      }),
    );
    items.push(...(res.Items ?? []));
    start = res.LastEvaluatedKey;
  } while (start);

  const savedClubIds: string[] = [];
  const rsvpEventIds: string[] = [];
  let profile: Record<string, unknown> | undefined;
  for (const item of items) {
    const sk = String(item.sk);
    if (sk === 'PROFILE') profile = item;
    else if (sk.startsWith('SAVED#')) savedClubIds.push(sk.slice('SAVED#'.length));
    else if (sk.startsWith('RSVP#')) rsvpEventIds.push(sk.slice('RSVP#'.length));
  }

  const p = stripKeys<Record<string, unknown>>(await ensureProfile(me, profile));
  const member: Member = {
    id: String(p.id),
    fullName: String(p.fullName),
    email: String(p.email),
    universityId: p.universityId as Member['universityId'],
    clubIds: (p.clubIds as string[] | undefined) ?? [],
    savedClubIds,
    rsvpEventIds,
    status: p.status as Member['status'],
  };
  return json(200, member);
});

/** PUT /me/saved-clubs/{clubId} (con sesión) → 204. Idempotente. */
export const saveClub = handler(async (event) => {
  const me = caller(event);
  const clubId = pathParam(event, 'clubId');
  const club = await db.send(new GetCommand({ TableName: table(), Key: keys.clubPk(clubId) }));
  if (!club.Item || (club.Item as Club).status !== 'approved') throw new HttpError(404, 'not_found', 'Ese club no existe.');

  await db.send(
    new PutCommand({
      TableName: table(),
      Item: { ...keys.savedClub(me.email, clubId), clubId, createdAt: new Date().toISOString() },
    }),
  );
  return noContent();
});

/** DELETE /me/saved-clubs/{clubId} (con sesión) → 204. Idempotente. */
export const unsaveClub = handler(async (event) => {
  const me = caller(event);
  const clubId = pathParam(event, 'clubId');
  const { pk, sk } = keys.savedClub(me.email, clubId);
  await db.send(new DeleteCommand({ TableName: table(), Key: { pk, sk } }));
  return noContent();
});
