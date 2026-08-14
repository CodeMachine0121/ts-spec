import { defineConfig, globalIgnores } from 'eslint/config';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettierConfig from 'eslint-config-prettier';

/**
 * Rules here enforce the conventions in CLAUDE.md so they are automated rather
 * than remembered. See `.sdd/UL-MAP.md` for the naming authority.
 */
export default defineConfig([
  globalIgnores(['dist/**', 'coverage/**', 'node_modules/**']),

  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,

  {
    languageOptions: {
      parserOptions: {
        projectService: {
          allowDefaultProject: ['eslint.config.js'],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // --- Explicit types only: `any` and `unknown` are both forbidden ---
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector: 'TSUnknownKeyword',
          message:
            'The `unknown` type is forbidden. Give an explicit named type instead (CLAUDE.md).',
        },
        {
          selector: 'TSAnyKeyword',
          message: 'The `any` type is forbidden. Give an explicit named type instead (CLAUDE.md).',
        },
        {
          selector: 'MethodDefinition[accessibility="private"]',
          message:
            'Private methods are forbidden. Extract a collaborator class instead of hiding a step (CLAUDE.md).',
        },
        {
          selector: 'MethodDefinition[static=true]',
          message:
            'Static methods are forbidden. Put the behaviour on an instance, or on a collaborator that is injected (CLAUDE.md).',
        },
        {
          selector: 'PropertyDefinition[static=true]',
          message:
            'Static properties are forbidden. Hold the value on an instance instead (CLAUDE.md).',
        },
        {
          selector: 'TSEnumDeclaration',
          message: 'Use a union of string literals instead of an enum.',
        },
      ],

      // --- Declare-then-assign is forbidden ---
      'init-declarations': 'off',
      '@typescript-eslint/init-declarations': ['error', 'always'],
      'prefer-const': 'error',
      'no-var': 'error',

      // --- Naming: interfaces carry an `I` prefix, no abbreviations by fiat ---
      '@typescript-eslint/naming-convention': [
        'error',
        {
          selector: 'interface',
          format: ['PascalCase'],
          prefix: ['I'],
        },
        {
          selector: 'typeAlias',
          format: ['PascalCase', 'camelCase'],
        },
        {
          selector: 'class',
          format: ['PascalCase'],
        },
      ],

      // --- Integers only for counting and indexing ---
      '@typescript-eslint/no-loss-of-precision': 'error',

      // --- General strictness ---
      '@typescript-eslint/explicit-function-return-type': [
        'error',
        { allowExpressions: false, allowTypedFunctionExpressions: true },
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', fixStyle: 'inline-type-imports' },
      ],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      eqeqeq: ['error', 'always'],
      'no-console': 'off',

      // Pure data shapes are a `type`. `interface` is reserved for behavioural
      // contracts and is re-enabled only in `src/domain/interface/` below.
      '@typescript-eslint/consistent-type-definitions': ['error', 'type'],
    },
  },

  // --- Behavioural contracts: the one place an `interface` belongs ---
  {
    files: ['src/domain/interface/**/*.ts'],
    rules: {
      '@typescript-eslint/consistent-type-definitions': 'off',
    },
  },

  // --- Layer boundaries: the domain imports nobody ---
  {
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/application/**',
                '**/controller/**',
                '**/infrastructure/**',
                '@/application/**',
                '@/controller/**',
                '@/infrastructure/**',
              ],
              message:
                'The domain must not import any other layer. Dependencies point inward (CLAUDE.md).',
            },
            {
              group: [
                'commander',
                'picocolors',
                '@cucumber/*',
                'node:*',
                'fs',
                'path',
                'http',
                'https',
              ],
              message:
                'The domain must not know about the CLI, the Gherkin AST, HTTP, ANSI codes, or the file system (CLAUDE.md).',
            },
          ],
        },
      ],
    },
  },

  // --- The application orchestrates services and never touches an entity ---
  {
    files: ['src/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/controller/**',
                '**/infrastructure/**',
                '@/controller/**',
                '@/infrastructure/**',
              ],
              message:
                'The application may depend on the domain only; implementations are injected at the composition root (CLAUDE.md).',
            },
            {
              group: ['**/domain/entity/**', '@/domain/entity/**'],
              message:
                'The application never touches an entity. Receive a DTO from a domain service instead (CLAUDE.md).',
            },
          ],
        },
      ],
    },
  },

  // --- The command translates arguments and holds no business logic ---
  {
    files: ['src/controller/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '**/domain/entity/**',
                '**/domain/service/**',
                '**/infrastructure/**',
                '@/domain/entity/**',
                '@/domain/service/**',
                '@/infrastructure/**',
              ],
              message:
                'A command depends on the application only, and contains no business logic (CLAUDE.md).',
            },
          ],
        },
      ],
    },
  },

  // --- Tests may reach anywhere and may use `private static` helpers ---
  {
    files: ['tests/**/*.ts'],
    rules: {
      'no-restricted-imports': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },

  // --- Config files run outside the layered source tree ---
  {
    files: ['*.config.ts', 'eslint.config.js'],
    rules: {
      '@typescript-eslint/explicit-function-return-type': 'off',
    },
  },

  prettierConfig,
]);
