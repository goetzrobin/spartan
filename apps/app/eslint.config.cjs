const nx = require('@nx/eslint-plugin');
const baseConfig = require('../../eslint.config.cjs');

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
					prefix: 'spartan',
					style: 'camelCase',
				},
			],
			'@angular-eslint/component-selector': [
				'error',
				{
					type: 'element',
					prefix: 'spartan',
					style: 'kebab-case',
				},
			],
			'@nx/enforce-module-boundaries': 'off',
			'@angular-eslint/prefer-on-push-component-change-detection': 'off',
			'@angular-eslint/directive-class-suffix': 'off',
			'@angular-eslint/component-class-suffix': 'off',
		},
	},
	{
		// Test pages are generated from the stories in apps/ui-stories (tools/verify/story-to-test-pages.mjs)
		// and keep the stories' code as it is: their selectors and their member names, which have to
		// match the inputs they bind to. The stories turn the same rules off
		// (apps/ui-stories/eslint.config.cjs), so they do not apply here. Template rules still do.
		// `no-explicit-any` is an error here, not the shared warning: the generator types every arg from
		// its story (StoryArgs<T>) and refuses to write a page with `any`, so one here is a bug.
		files: ['**/src/test-pages/**/*.ts'],
		rules: {
			'@angular-eslint/component-selector': 'off',
			'@typescript-eslint/consistent-type-imports': 'off',
			'@typescript-eslint/explicit-member-accessibility': 'off',
			'@typescript-eslint/naming-convention': 'off',
			'@typescript-eslint/no-explicit-any': 'error',
			'@nx/workspace-component-directive-key-order': 'off',
		},
	},
	{
		files: ['**/*.html'],
		// Override or add rules here
		rules: {
			// We should probably turn this on, but for now it's off
			'@angular-eslint/template/elements-content': 'off',
			'@angular-eslint/template/label-has-associated-control': 'off',
			'@angular-eslint/template/interactive-supports-focus': 'off',
			'@angular-eslint/template/click-events-have-key-events': 'off',
		},
	},
	{
		files: ['**/*.json'],
		// Override or add rules here
		rules: {
			'@nx/dependency-checks': 'off',
		},
	},
];
