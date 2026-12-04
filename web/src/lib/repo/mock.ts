import type { Repository } from './types';
import { clubs, events, universities } from './mock-data';

/** Adaptador de relleno: lee de `mock-data.ts`, en memoria. */
export function createMockRepository(now: () => Date = () => new Date()): Repository {
  const byStart = (a: { startsAt: string }, b: { startsAt: string }) => a.startsAt.localeCompare(b.startsAt);

  return {
    async listUniversities() {
      return [...universities].sort((a, b) => a.order - b.order);
    },
    async getUniversity(id) {
      return universities.find((u) => u.id === id);
    },
    async listClubs(q = {}) {
      return clubs
        .filter((c) => c.status === 'approved')
        .filter((c) => !q.universityId || c.universityId === q.universityId)
        .filter((c) => !q.area || c.areas.includes(q.area));
    },
    async getClubBySlug(slug) {
      return clubs.find((c) => c.slug === slug);
    },
    async getClub(id) {
      return clubs.find((c) => c.id === id);
    },
    async listEvents(q = {}) {
      const from = q.from ?? now().toISOString();
      const list = events
        .filter((e) => e.status === 'published' || (q.includeCancelled && e.status === 'cancelled'))
        .filter((e) => e.endsAt >= from)
        .filter((e) => !q.to || e.startsAt <= q.to)
        .filter((e) => !q.universityId || e.universityId === q.universityId)
        .filter((e) => !q.clubId || e.clubId === q.clubId)
        .filter((e) => !q.type || e.type === q.type)
        .sort(byStart);
      return q.limit ? list.slice(0, q.limit) : list;
    },
    async getEventBySlug(slug) {
      return events.find((e) => e.slug === slug);
    },
  };
}
