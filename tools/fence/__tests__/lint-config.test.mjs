import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fenceProblems } from '../fence-message.mjs';

// The messages the shared ESLint configs give no-restricted-imports and no-restricted-syntax. ESLint
// puts "'<source>' import is restricted from being used." in front of a no-restricted-imports message.

const require = createRequire(import.meta.url);
const CONFIGS = ['../../eslint/next-generation.cjs'];

// Messages that still miss the grammar. Their text is part of the rule options, so rewording one is the
// repo owner's decision. Each one must still fail the grammar: once it is rewritten, remove it here.
const PENDING = new Set([
	'The Angular CDK is a 1.x foundation that 2.0 retires. Build on the brain building blocks instead.',
	'BrnOverlay is a 1.x foundation that 2.0 retires. Build on the brain building blocks instead.',
	'Compose small building blocks instead of extending a base class.',
	'Use an input, an output and a default input instead of model().',
]);

function* restrictedMessages(config) {
	for (const block of config) {
		for (const [rule, setting] of Object.entries(block.rules ?? {})) {
			if (!Array.isArray(setting)) continue;
			for (const option of setting.slice(1)) {
				if (rule === 'no-restricted-imports') {
					for (const path of option.paths ?? []) {
						yield [path.message, `'${path.name}' import is restricted from being used. ${path.message}`];
					}
					for (const pattern of option.patterns ?? []) {
						yield [
							pattern.message,
							`'${pattern.group[0]}' import is restricted from being used by a pattern. ${pattern.message}`,
						];
					}
				}
				if (rule === 'no-restricted-syntax') yield [option.message, option.message];
			}
		}
	}
}

describe('shared ESLint config messages follow the fence-message grammar', () => {
	for (const file of CONFIGS) {
		it(file, () => {
			const messages = [...restrictedMessages(require(file))];
			assert.ok(messages.length > 0);
			for (const [option, message] of messages) {
				if (PENDING.has(option))
					assert.notDeepEqual(fenceProblems(message), [], `${message} now passes: drop it from PENDING`);
				else assert.deepEqual(fenceProblems(message), [], message);
			}
		});
	}

	it('lists only pending messages that still exist', () => {
		const options = new Set(
			CONFIGS.flatMap((file) => [...restrictedMessages(require(file))].map(([option]) => option)),
		);
		assert.deepEqual(
			[...PENDING].filter((message) => !options.has(message)),
			[],
		);
	});
});

describe('the next-generation rules', () => {
	const eslint = new ESLint({ cwd: fileURLToPath(new URL('../../..', import.meta.url)) });
	const rules = ['no-restricted-imports', 'no-restricted-syntax', '@nx/workspace-next-effect-needs-reason'];
	const rulesOf = async (file) => {
		const config = await eslint.calculateConfigForFile(file);
		return rules.map((rule) => config?.rules?.[rule]);
	};

	it('hold the filter program of core as they hold a -next file, and no other helper of core', async () => {
		const expected = await rulesOf('libs/brain/filter-next/src/lib/brn-filter-program.ts');
		for (const [index, rule] of rules.entries()) assert.equal(expected[index]?.[0], 2, rule);
		assert.deepEqual(await rulesOf('libs/brain/core/src/helpers/brn-filter-program.ts'), expected);
		assert.notDeepEqual(await rulesOf('libs/brain/core/src/helpers/brn-program.ts'), expected);
	});
});
