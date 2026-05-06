module.exports = [
  {
    ignores: ['node_modules/**', 'src/**/*.ts', 'src/controllers/cryptocontroller.js', 'src/models/user.model.js'],
  },
  {
    files: ['server.js', 'src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2021,
      sourceType: 'script',
    },
    linterOptions: {
      reportUnusedDisableDirectives: true,
    },
    rules: {
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
      'no-console': 'off',
    },
  },
];
