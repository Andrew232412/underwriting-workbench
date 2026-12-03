// @ts-check
const eslint = require('@eslint/js');
const { defineConfig, globalIgnores } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');
const boundaries = require('eslint-plugin-boundaries');

/**
 * Architecture layers (see docs/wiki/architecture.md):
 *   core     -> src/app/core/**              app-wide singletons    may import core, shared
 *   shared   -> src/app/shared/**            presentational/utils   may import shared only
 *   feature  -> src/app/features/<name>/**   one per business area  may import core, shared, own feature
 * Files directly in src/app (app.ts, app.config.ts, app.routes.ts) are the composition root:
 * they are left unclassified on purpose so they can wire every layer together.
 */
const layerBoundaries = {
  files: ['src/**/*.ts'],
  plugins: { boundaries },
  settings: {
    'import/resolver': { typescript: { alwaysTryTypes: true } },
    'boundaries/elements': [
      { type: 'core', pattern: 'src/app/core' },
      { type: 'shared', pattern: 'src/app/shared' },
      { type: 'feature', pattern: 'src/app/features/*', capture: ['feature'] },
    ],
  },
  rules: {
    'boundaries/dependencies': [
      'error',
      {
        default: 'disallow',
        policies: [
          {
            from: { element: { type: 'core' } },
            allow: { to: { element: { types: ['core', 'shared'] } } },
          },
          { from: { element: { type: 'shared' } }, allow: { to: { element: { type: 'shared' } } } },
          {
            from: { element: { type: 'feature' } },
            allow: {
              to: {
                element: [
                  { types: ['core', 'shared'] },
                  { type: 'feature', captured: { feature: '{{ from.element.captured.feature }}' } },
                ],
              },
            },
            message:
              'Features must not import other features; move shared code to shared/ or core/.',
          },
        ],
      },
    ],
  },
};

module.exports = defineConfig([
  globalIgnores(['dist/', 'coverage/', '.angular/', 'playwright-report/', 'test-results/']),
  {
    files: ['**/*.ts', '**/*.mts', '**/*.mjs'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommendedTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      angular.configs.tsRecommended,
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: __dirname },
    },
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      // Modern Angular only: inject(), signals, host metadata, stable APIs.
      '@angular-eslint/prefer-inject': 'error',
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-output-readonly': 'error',
      '@angular-eslint/prefer-host-metadata-property': 'error',
      '@angular-eslint/no-uncalled-signals': 'error',
      '@angular-eslint/computed-must-return': 'error',
      '@angular-eslint/no-implicit-take-until-destroyed': 'error',
      '@angular-eslint/use-lifecycle-interface': 'error',
      '@angular-eslint/no-experimental': 'error',
      '@angular-eslint/no-developer-preview': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      // Angular's Validators.required etc. are static and safe to pass unbound.
      '@typescript-eslint/unbound-method': ['error', { ignoreStatic: true }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
    },
  },
  layerBoundaries,
  {
    // Plain-JS mock API: type-checked by `npm run typecheck` (checkJs), which already
    // reports undefined identifiers, so the untyped no-undef rule is redundant here.
    files: ['**/*.mjs'],
    rules: { 'no-undef': 'off' },
  },
  {
    // node:test registers suites through the promises describe()/it() return.
    files: ['**/*.test.mjs'],
    rules: { '@typescript-eslint/no-floating-promises': 'off' },
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/prefer-control-flow': 'error',
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
      '@angular-eslint/template/prefer-class-binding': 'error',
      '@angular-eslint/template/prefer-style-binding': 'error',
      '@angular-eslint/template/button-has-type': 'error',
      '@angular-eslint/template/no-positive-tabindex': 'error',
      '@angular-eslint/template/table-scope': 'error',
    },
  },
]);
