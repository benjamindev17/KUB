/* Des octets écrits avec les seules lettres qu'une adresse web accepte, et l'inverse. */
export const enLettres = octets =>
  btoa(String.fromCharCode(...octets))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

export const enOctets = lettres =>
  Uint8Array.from(atob(lettres.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
