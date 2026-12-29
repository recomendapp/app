import baseConfig from '../../eslint.config.mjs';

export default [
  ...baseConfig,
  {
    files: ['**/*.json'],
    rules: {
      '@nx/dependency-checks': [
        'error',
        {
          // The showcase scripts are local tools (bun showcase), run from the workspace root's
          // dependencies: the lib's consumers never load them.
          ignoredFiles: [
            '{projectRoot}/eslint.config.{js,cjs,mjs,ts,cts,mts}',
            '{projectRoot}/scripts/showcase/**',
          ],
          // @better-auth/core isn't imported directly: it's a direct dependency only to give
          // TypeScript a single resolution path for the type better-auth re-exports (see
          // https://github.com/better-auth/better-auth/issues/9189).
          ignoredDependencies: ['@better-auth/core'],
        },
      ],
    },
    languageOptions: {
      parser: await import('jsonc-eslint-parser'),
    },
  },
];
