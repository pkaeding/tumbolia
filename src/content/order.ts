import type { Chamber } from './types';
/** The loop, going inward. After the last comes the first. */
export const ORDER = ['rising', 'crab', 'mu', 'figure', 'recursion', 'record', 'ants', 'typo', 'halting', 'godel', 'mirror'] as const;
export type Id = (typeof ORDER)[number];
const files = import.meta.glob<{ default: Chamber }>('./chambers/*.ts', { eager: true });
const byId = new Map(Object.values(files).map((f) => [f.default.id, f.default]));
/** Chambers in loop order. One whose words are not written yet is left out. */
export const CHAMBERS: Chamber[] = ORDER.flatMap((id) => byId.get(id) ?? []);
