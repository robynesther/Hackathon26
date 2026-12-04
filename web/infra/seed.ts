/**
 * Carga los datos de relleno (`src/lib/repo/mock-data.ts`) en la tabla de
 * DynamoDB. Se ejecuta a mano, nunca en el build:
 *
 *   SEA_TABLE=<nombre> AWS_PROFILE=<perfil> node infra/seed.ts
 *   SEA_TABLE=<nombre> node infra/seed.ts --dry-run   # solo enseña lo que escribiría
 *
 * Node ≥ 22.18 ejecuta TypeScript directamente (type stripping). Sobrescribe
 * los elementos con la misma clave; no borra nada.
 */
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { BatchWriteCommand, DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import { clubs, events, universities } from '../src/lib/repo/mock-data.ts';
import { keys } from '../functions/lib/keys.ts';

const dryRun = process.argv.includes('--dry-run');
const tableName = process.env.SEA_TABLE;
const region = process.env.SEA_AWS_REGION ?? process.env.AWS_REGION ?? 'eu-south-2';

if (!tableName) {
  console.error('Falta SEA_TABLE (nombre de la tabla; sale en los outputs de `sst deploy`).');
  process.exit(1);
}

const items: Record<string, unknown>[] = [
  ...universities.map((u) => ({ ...keys.university(u.id, u.order), ...u })),
  ...clubs.map((c) => ({ ...keys.club(c.id, c.slug, c.status, c.universityId), ...c })),
  // `taken` siempre presente: la condición de aforo de las reservas lo necesita.
  ...events.map((e) => ({ ...keys.event(e.id, e.slug, e.status, e.endsAt), ...e, taken: e.taken ?? 0 })),
];

console.log(`${items.length} elementos → ${tableName} (${region})${dryRun ? ' [dry-run]' : ''}`);

if (dryRun) {
  for (const item of items) console.log(`  ${item.pk} ${item.sk}`);
  process.exit(0);
}

const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region }), {
  marshallOptions: { removeUndefinedValues: true },
});

for (let i = 0; i < items.length; i += 25) {
  let pending: Record<string, unknown>[] | undefined = items.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } }));
  for (let attempt = 0; pending?.length && attempt < 5; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 200 * 2 ** attempt));
    const res = await db.send(new BatchWriteCommand({ RequestItems: { [tableName]: pending as never } }));
    pending = res.UnprocessedItems?.[tableName] as Record<string, unknown>[] | undefined;
  }
  if (pending?.length) throw new Error(`${pending.length} elementos sin escribir tras 5 intentos`);
}

console.log('Hecho.');
