// ESLint configuration for the ROAD.rw frontend.
//
// The codebase predates linting, so the first pass is intentionally close to
// eslint:recommended plus the React/JSX rules that catch real bugs. Rules that
// only produce stylistic churn on the existing code are disabled or downgraded
// to warnings so `npm run lint` stays a useful signal rather than a wall of
// noise. New/edited files should still be warning-clean.
module.exports = {
  root: true,
  env: { browser: true, es2022: true, node: true },
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ecmaFeatures: { jsx: true },
  },
  settings: { react: { version: 'detect' } },
  plugins: ['react', 'react-hooks'],
  extends: [
    'eslint:recommended',
    'plugin:react/recommended',
    'plugin:react-hooks/recommended',
  ],
  rules: {
    // The JSX runtime is automatic (Vite), so React need not be in scope.
    'react/react-in-jsx-scope': 'off',
    // This project uses JSDoc typedefs, not prop-types.
    'react/prop-types': 'off',
    // Apostrophes/quote marks in prose are deliberate across the UI copy.
    'react/no-unescaped-entities': 'off',
    // Allow intentionally-unused identifiers prefixed with _.
    'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    'react-hooks/exhaustive-deps': 'warn',
  },
  ignorePatterns: [
    'dist',
    'dist_*/',
    '.smoke',
    '.smoke-dist',
    'node_modules',
    'e2e',
    'tools',
    '*.config.js',
    '.eslintrc.cjs',
  ],
}
