import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';

/**
 * Flat config do ESLint 9 — substitui o .eslintrc.cjs.
 *
 * A migração foi feita para sair do ESLint 8, que está em fim de vida e
 * arrasta dependências transitivas com avisos de segurança abertos
 * (@humanwhocodes/config-array, minimatch, glob, rimraf). São ferramentas de
 * desenvolvimento — não vão para o navegador —, mas poluíam o `npm audit` e
 * escondiam avisos que importam.
 *
 * As regras são as mesmas do arquivo antigo.
 */
export default [
  { ignores: ['dist/**', 'node_modules/**'] },

  js.configs.recommended,
  react.configs.flat.recommended,
  react.configs.flat['jsx-runtime'],

  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.es2020,
      },
      parserOptions: {
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: {
      'react-hooks': reactHooks,
    },
    settings: {
      react: { version: '18.2' },
    },
    rules: {
      // Apenas as duas regras clássicas de hooks, que é o que o
      // .eslintrc.cjs anterior aplicava.
      //
      // O eslint-plugin-react-hooks v7 traz também as regras do React
      // Compiler (`immutability`, `set-state-in-effect`, entre outras). Elas
      // apontam 39 pontos neste código — são melhorias legítimas, mas exigem
      // refatoração e não têm relação com o motivo desta migração (sair do
      // ESLint 8, que está em fim de vida). Adotar depois, como tarefa
      // própria, ativando `...reactHooks.configs.recommended.rules`.
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',

      'react/prop-types': 'off',
      // `const { senha, ...resto } = obj` é o jeito idiomático de omitir um
      // campo antes de mandar ao servidor; não é variável esquecida.
      'no-unused-vars': ['warn', { ignoreRestSiblings: true }],
      'no-console': 'off',
    },
  },

  // Arquivos de configuração rodam em Node, não no navegador.
  {
    files: ['vite.config.js', 'eslint.config.js', 'scripts/**/*.js'],
    languageOptions: {
      globals: { ...globals.node },
    },
  },
];
