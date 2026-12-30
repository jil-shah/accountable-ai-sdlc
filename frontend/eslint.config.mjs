import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import a11y from 'eslint-plugin-jsx-a11y'
import hooks from 'eslint-plugin-react-hooks'
import ts from 'typescript-eslint'

export default defineConfig(
  { ignores: ['dist/**', 'coverage/**'] },
  {
    files: ['**/*.{js,mjs,jsx,ts,tsx}'],
    extends: [
      js.configs.recommended,
      ts.configs.recommended,
      hooks.configs.flat.recommended,
      a11y.flatConfigs.recommended,
    ],
    rules: { complexity: ['error', 15] },
  },
)
