const nx = require('@nx/eslint-plugin');
const baseConfig = require('../../eslint.config.cjs');
const strictLibrary = require('../../tools/eslint/strict-library.cjs');
const nextGeneration = require('../../tools/eslint/next-generation.cjs');

module.exports = [
	...baseConfig,
	...nx.configs['flat/angular'],
	...nx.configs['flat/angular-template'],
	{
		files: ['**/*.ts'],
		rules: {
			'@angular-eslint/directive-selector': [
				'error',
				{
					type: 'attribute',
					prefix: 'brn',
					style: 'camelCase',
				},
			],
			'@angular-eslint/component-selector': [
				'error',
				{
					type: 'element',
					prefix: 'brn',
					style: 'kebab-case',
				},
			],
			// we may want to enable these at some point
			'@angular-eslint/template/click-events-have-key-events': 'off',
			'@angular-eslint/template/interactive-supports-focus': 'off',
			'@angular-eslint/template/label-has-associated-control': 'off',
			'@angular-eslint/directive-class-suffix': 'off',
			'@angular-eslint/component-class-suffix': 'off',
			'@angular-eslint/no-input-rename': 'off',
			'@angular-eslint/no-output-rename': 'off',
			'@angular-eslint/no-output-native': 'off',
			'@angular-eslint/prefer-output-readonly': 'error',
			'@angular-eslint/prefer-on-push-component-change-detection': ['error'],
			'@angular-eslint/prefer-signals': ['error'],
			'@nx/workspace-avoid-component-styles': 'error',
		},
	},
	{
		files: ['**/__tests__/*.ts'],
		rules: {
			'@angular-eslint/prefer-signals': 'off',
			'@angular-eslint/directive-selector': 'off',
			'@angular-eslint/component-selector': 'off',
		},
	},
	{
		files: ['**/*.html'],
		// Override or add rules here
		rules: {
			// we may want to enable these at some point
			'@angular-eslint/template/click-events-have-key-events': 'off',
			'@angular-eslint/template/interactive-supports-focus': 'off',
			'@angular-eslint/template/label-has-associated-control': 'off',
		},
	},
	{
		files: ['**/*.json'],
		rules: {
			'@nx/dependency-checks': [
				'error',
				{
					ignoredFiles: [
						'{projectRoot}/eslint.config.{js,cjs,mjs}',
						'{projectRoot}/vite.config.{ts,mts}',
						'{projectRoot}/**/test-setup.ts',
						'{projectRoot}/**/test-setup.server.ts',
						'{projectRoot}/src/testing/**/*.ts',
						'{projectRoot}/**/*.spec.ts',
						'{projectRoot}/**/*.stories.ts',
					],
					// tailwindcss and tw-animate-css are required peer dependencies consumed through the
					// CSS preset (@import in hlm-tailwind-preset.css), which the dependency check cannot detect.
					ignoredDependencies: ['tailwindcss', 'tw-animate-css'],
				},
			],
		},
		languageOptions: {
			parser: require('jsonc-eslint-parser'),
		},
	},
	...strictLibrary,
	...nextGeneration,
];
