/** Lowercase without accents, to compare or search names and descriptions ("Café" as "cafe"). */
export const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
