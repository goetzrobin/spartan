const path = require('node:path');
const nx = require('@nx/eslint-plugin');
const tseslint = require('typescript-eslint');

const vocabularies = require('./shared-vocabulary.json');

const root = path.resolve(__dirname, '../..');

const TIMER_RUNNERS = ['/libs/brain/popover-next/src/lib/brn-popover-time-executor\\.ts$'];
const ENGINE_FILES = ['/libs/brain/popover-next/src/'];

const everywhere = {
	'@nx/workspace-overlay-no-mutable-fields': 'error',
	'@nx/workspace-overlay-no-closure-state': 'error',
	'@nx/workspace-overlay-no-module-state': 'error',
	'@nx/workspace-overlay-no-raw-timers': ['error', { allow: TIMER_RUNNERS }],
	'@nx/workspace-overlay-no-output-veto': 'error',
	'@nx/workspace-overlay-true-events': ['error', { contracts: { BrnPopoverEvent: { home: ENGINE_FILES } } }],
	'@nx/workspace-overlay-shared-vocabulary': ['error', { vocabularies }],
	'@nx/workspace-overlay-no-effect': 'error',
};

const outsideModels = {
	'@nx/workspace-overlay-no-linked-signal': 'error',
	'@nx/workspace-overlay-no-signal-fields': 'error',
};

const models = {
	'@nx/workspace-overlay-pure-model': 'error',
	'@nx/workspace-overlay-branded-units': 'error',
	'@nx/workspace-overlay-no-default-case': 'error',
	'@nx/workspace-overlay-explicit-state-types': 'error',
	'@typescript-eslint/switch-exhaustiveness-check': [
		'error',
		{
			allowDefaultCaseForExhaustiveSwitch: false,
			considerDefaultExhaustiveForUnions: false,
			requireDefaultForNonUnion: false,
		},
	],
};

module.exports = [
	{
		ignores: [
			'**/dist/**',
			'**/node_modules/**',
			'**/*.spec.ts',
			'**/*.test.ts',
			'**/__tests__/**',
			'**/test-setup.ts',
			'**/src/testing/**',
			'**/*.stories.ts',
		],
	},
	{
		files: ['libs/brain/*-next/src/**/*.ts'],
		languageOptions: {
			parser: tseslint.parser,
			parserOptions: {
				projectService: true,
				tsconfigRootDir: root,
			},
		},
		plugins: {
			'@nx': nx,
			'@typescript-eslint': tseslint.plugin,
		},
		linterOptions: {
			noInlineConfig: true,
			reportUnusedDisableDirectives: 'off',
		},
		rules: everywhere,
	},
	{
		files: ['libs/brain/*-next/src/**/*.ts'],
		ignores: ['libs/brain/*-next/src/**/model/**'],
		rules: outsideModels,
	},
	{
		files: ['libs/brain/*-next/src/**/model/**/*.ts'],
		rules: models,
	},
];

module.exports.EXPLICIT_STATE_RULES = [
	...Object.keys(everywhere),
	...Object.keys(outsideModels),
	...Object.keys(models),
];
