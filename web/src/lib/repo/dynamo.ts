import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, QueryCommand, type QueryCommandInput } from '@aws-sdk/lib-dynamodb';
import type { Club, SeaEvent, University } from '../domain/types';
import { GSI1, GSI2, keys, stripKeys } from '../../../functions/lib/keys';
import type { Repository } from './types';

export interface DynamoRepoOptions {
  tableName: string;
  region?: string;
  now?: () => Date;
}

/**
 * Adaptador de DynamoDB: solo lectura del contenido público. Diseño de
 * claves en `infra/data-model.md`. Lo activa `SEA_DATA=dynamo` (ver
 * `index.ts`); la tabla llega en `SEA_TABLE`.
 */
export function createDynamoRepository({ tableName, region, now = () => new Date() }: DynamoRepoOptions): Repository {
  const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region }), {
    marshallOptions: { removeUndefinedValues: true },
  });

  async function queryAll<T>(input: Omit<QueryCommandInput, 'TableName'>): Promise<T[]> {
    const out: T[] = [];
    let start: Record<string, unknown> | undefined;
    do {
      const res = await db.send(new QueryCommand({ ...input, TableName: tableName, ExclusiveStartKey: start }));
      for (const item of res.Items ?? []) out.push(stripKeys<T>(item));
      start = res.LastEvaluatedKey;
    } while (start);
    return out;
  }

  async function getItem<T>(key: { pk: string; sk: string }): Promise<T | undefined> {
    const res = await db.send(new GetCommand({ TableName: tableName, Key: key }));
    return res.Item ? stripKeys<T>(res.Item) : undefined;
  }

  async function bySlug<T>(index: string, gsi2pk: string): Promise<T | undefined> {
    const [first] = await queryAll<T>({
      IndexName: index,
      KeyConditionExpression: 'gsi2pk = :pk',
      ExpressionAttributeValues: { ':pk': gsi2pk },
      Limit: 1,
    });
    return first;
  }

  const byStart = (a: SeaEvent, b: SeaEvent) => a.startsAt.localeCompare(b.startsAt);

  return {
    async listUniversities() {
      // gsi1sk = orden con ceros + id: ya vienen ordenadas.
      return queryAll<University>({
        IndexName: GSI1,
        KeyConditionExpression: 'gsi1pk = :pk',
        ExpressionAttributeValues: { ':pk': 'UNIS' },
      });
    },
    async getUniversity(id) {
      return getItem<University>(keys.universityPk(id));
    },
    async listClubs(q = {}) {
      const values: Record<string, unknown> = { ':pk': keys.clubsByStatus('approved') };
      let cond = 'gsi1pk = :pk';
      if (q.universityId) {
        cond += ' AND begins_with(gsi1sk, :uni)';
        values[':uni'] = `${q.universityId}#`;
      }
      const list = await queryAll<Club>({
        IndexName: GSI1,
        KeyConditionExpression: cond,
        ExpressionAttributeValues: values,
      });
      return q.area ? list.filter((c) => c.areas.includes(q.area!)) : list;
    },
    async getClubBySlug(slug) {
      return bySlug<Club>(GSI2, keys.clubSlug(slug));
    },
    async getClub(id) {
      return getItem<Club>(keys.clubPk(id));
    },
    async listEvents(q = {}) {
      const from = q.from ?? now().toISOString();
      const statuses = q.includeCancelled ? ['published', 'cancelled'] : ['published'];

      const filters: string[] = [];
      const values: Record<string, unknown> = { ':from': from };
      const names: Record<string, string> = {};
      if (q.to) {
        filters.push('startsAt <= :to');
        values[':to'] = q.to;
      }
      if (q.universityId) {
        filters.push('universityId = :uni');
        values[':uni'] = q.universityId;
      }
      if (q.clubId) {
        filters.push('clubId = :club');
        values[':club'] = q.clubId;
      }
      if (q.type) {
        filters.push('#type = :type');
        names['#type'] = 'type';
        values[':type'] = q.type;
      }

      const lists = await Promise.all(
        statuses.map((status) =>
          queryAll<SeaEvent>({
            IndexName: GSI1,
            // gsi1sk = `${endsAt}#${id}`: los que terminan a partir de `from`.
            KeyConditionExpression: 'gsi1pk = :pk AND gsi1sk >= :from',
            FilterExpression: filters.length ? filters.join(' AND ') : undefined,
            ExpressionAttributeNames: Object.keys(names).length ? names : undefined,
            ExpressionAttributeValues: { ...values, ':pk': keys.eventsByStatus(status) },
          }),
        ),
      );
      const list = lists.flat().sort(byStart);
      return q.limit ? list.slice(0, q.limit) : list;
    },
    async getEventBySlug(slug) {
      return bySlug<SeaEvent>(GSI2, keys.eventSlug(slug));
    },
  };
}
