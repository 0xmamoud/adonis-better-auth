import { defineConfig } from 'vite-plus'

export default defineConfig({
  lint: {
    plugins: ['typescript', 'unicorn', 'node', 'promise', 'oxc'],
    jsPlugins: ['eslint-plugin-sonarjs'],
    categories: {
      correctness: 'error',
      suspicious: 'error',
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    ignorePatterns: ['build/**', 'coverage/**', 'tests/types/**'],
    rules: {
      eqeqeq: ['error', 'always'],
      curly: ['error', 'all'],
      'typescript/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      'typescript/no-shadow': 'error',
      'unicorn/filename-case': ['error', { case: 'snakeCase' }],
      'unicorn/prefer-node-protocol': 'error',
      'unicorn/no-lonely-if': 'error',
      'no-nested-ternary': 'error',
      'sonarjs/cognitive-complexity': ['error', 15],
      'sonarjs/no-identical-functions': 'error',
      'sonarjs/prefer-immediate-return': 'error',
      'sonarjs/prefer-single-boolean-return': 'error',
    },
  },
  fmt: {
    singleQuote: true,
    semi: false,
    printWidth: 100,
    trailingComma: 'es5',
    ignorePatterns: ['build/**', 'docs/**', 'coverage/**', '**/*.html'],
  },
  pack: {
    entry: [
      './index.ts',
      './configure.ts',
      './commands/better_auth_migrate.ts',
      './stubs/main.ts',
      './providers/better_auth_provider.ts',
      './src/middleware/initialize_auth_middleware.ts',
      './services/main.ts',
      './src/types.ts',
    ],
    outDir: './build',
    clean: true,
    format: 'esm',
    minify: 'dce-only',
    fixedExtension: false,
    dts: false,
    treeshake: false,
    sourcemap: false,
    target: 'esnext',
    copy: [
      { from: 'stubs/config', to: 'build' },
      { from: 'stubs/middleware', to: 'build' },
    ],
  },
})
