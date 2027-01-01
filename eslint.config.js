/* Le navigateur pour src/, Node pour le reste. Aucune dépendance : les règles sont listées une à une. */
const navigateur =
  'AudioContext Blob CSS DecompressionStream Image Path2D ResizeObserver Response TextDecoder TextEncoder URL URLSearchParams addEventListener atob btoa cancelAnimationFrame clearTimeout console crypto document fetch history localStorage location matchMedia navigator performance requestAnimationFrame sessionStorage setTimeout window';
const node = 'Buffer URL console process setTimeout';
const globales = noms => Object.fromEntries(noms.split(' ').map(n => [n, 'readonly']));

const regles = {
  'no-undef': 'error',
  'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' }],
  'no-const-assign': 'error',
  'no-dupe-keys': 'error',
  'no-dupe-args': 'error',
  'no-duplicate-imports': 'error',
  'no-fallthrough': 'error',
  'no-import-assign': 'error',
  'no-redeclare': 'error',
  'no-shadow-restricted-names': 'error',
  'no-unreachable': 'error',
  'no-unsafe-optional-chaining': 'error',
  'no-use-before-define': ['error', { functions: false, classes: false, variables: false }],
  'no-var': 'error',
  'prefer-const': ['error', { destructuring: 'all' }],
  eqeqeq: 'error',
  'use-isnan': 'error',
  'valid-typeof': 'error',
};

export default [
  { ignores: ['_site/**'] },
  { files: ['**/*.{js,mjs}'], languageOptions: { ecmaVersion: 2024, sourceType: 'module' }, rules: regles },
  { files: ['src/**'], languageOptions: { globals: globales(navigateur) } },
  { files: ['service.js'], languageOptions: { globals: globales('AbortSignal Response URL caches fetch self') } },
  { files: ['outils/**', 'tests/**', 'eslint.config.js'], languageOptions: { globals: globales(node) } },
];
