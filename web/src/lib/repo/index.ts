import type { Repository } from './types';
import { createMockRepository } from './mock';

export type { Repository, EventQuery, ClubQuery } from './types';

let repo: Repository | undefined;

/**
 * El repositorio que usan las páginas. Hoy: datos de relleno.
 * Con `SEA_DATA=dynamo` (lo pone el despliegue de SST) se cambiará al
 * adaptador de DynamoDB sin tocar ninguna página.
 */
export function getRepo(): Repository {
  repo ??= createMockRepository();
  return repo;
}
