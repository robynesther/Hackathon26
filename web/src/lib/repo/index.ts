import type { Repository } from './types';
import { createMockRepository } from './mock';
import { createDynamoRepository } from './dynamo';

export type { Repository, EventQuery, ClubQuery } from './types';

let repo: Repository | undefined;

/**
 * El repositorio que usan las páginas.
 * - `SEA_DATA=dynamo` (lo pone el despliegue de SST, junto con `SEA_TABLE`):
 *   DynamoDB.
 * - Cualquier otro caso (desarrollo, `astro build` sin AWS): datos de relleno.
 *
 * Se lee `process.env` en tiempo de ejecución (build o Lambda), nunca en el
 * navegador: `getRepo()` solo se llama desde el frontmatter de las páginas.
 */
export function getRepo(): Repository {
  repo ??= pick();
  return repo;
}

function pick(): Repository {
  const env = typeof process === 'undefined' ? {} : process.env;
  if (env.SEA_DATA !== 'dynamo') return createMockRepository();
  if (!env.SEA_TABLE) throw new Error('SEA_DATA=dynamo necesita SEA_TABLE (nombre de la tabla de DynamoDB).');
  return createDynamoRepository({
    tableName: env.SEA_TABLE,
    region: env.SEA_AWS_REGION ?? env.AWS_REGION ?? 'eu-south-2',
  });
}
