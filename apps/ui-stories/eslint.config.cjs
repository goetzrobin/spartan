const baseConfig = require('../../eslint.config.cjs');

module.exports = [
	...baseConfig,
	{
		files: ['**/stories/**/*.ts'],
		rules: {
			// The one shape tools/verify/story-to-test-pages.mjs reads (tools/eslint-rules/rules/story-format.ts).
			'@nx/workspace-story-format': 'error',
			// The generated test pages copy the stories' helper code as it is, and the docs app turns these
			// rules off for them (apps/app/eslint.config.cjs): member names have to match the inputs they
			// bind to, and args are loosely typed.
			'@typescript-eslint/explicit-member-accessibility': 'off',
			'@typescript-eslint/naming-convention': 'off',
			'@typescript-eslint/no-explicit-any': 'off',
			'@nx/workspace-component-directive-key-order': 'off',
		},
	},
];
