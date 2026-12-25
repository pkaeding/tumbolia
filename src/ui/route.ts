import { ORDER } from '../content/order';
/** The address of a chamber, and back. */
export const link = (id: string) => `#/${id}`;
export function parse(hash: string): string | null {
  const id = hash.replace(/^#\/?/, '').split('/')[0] ?? '';
  return (ORDER as readonly string[]).includes(id) ? id : null;
}
