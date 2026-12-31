export const hasard = (a, b) => a + Math.random() * (b - a);
export const borne = (x, a, b) => Math.max(a, Math.min(b, x));

/* Démarre vite et finit en douceur ; t va de 0 à 1. */
export const adoucit = t => 1 - (1 - t) ** 3;
