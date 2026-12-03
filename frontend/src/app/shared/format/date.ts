/** 2026-11-30 as 30/11/2026. Show it inside a .num element. */
export function formatDate(iso: string): string {
  return iso.split('-').reverse().join('/');
}
