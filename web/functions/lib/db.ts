import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';

/** Cliente compartido entre invocaciones (se crea una vez por contenedor). */
export const db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
  marshallOptions: { removeUndefinedValues: true },
});

/** Nombre de la tabla: lo pone `sst.config.ts` en `SEA_TABLE`. */
export function table(): string {
  const name = process.env.SEA_TABLE;
  if (!name) throw new Error('Falta SEA_TABLE');
  return name;
}

/** `TransactionCanceledException`: motivo de cada operación, en orden. */
export function cancellationCodes(err: unknown): string[] | undefined {
  if (!err || typeof err !== 'object' || (err as { name?: string }).name !== 'TransactionCanceledException') return undefined;
  const reasons = (err as { CancellationReasons?: { Code?: string }[] }).CancellationReasons ?? [];
  return reasons.map((r) => r.Code ?? 'None');
}

export const isConditionFailed = (err: unknown) =>
  !!err && typeof err === 'object' && (err as { name?: string }).name === 'ConditionalCheckFailedException';
