import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';
import { fenceProblems } from '../fence-message.mjs';

// The messages the shared ESLint configs give no-restricted-imports and no-restricted-syntax. ESLint
// puts "'<source>' import is restricted from being used." in front of a no-restricted-imports message.

const require = createRequire(import.meta.url);
const CONFIGS = ['../../eslint/next-generation.cjs'];

// Messages that still miss the grammar. Their text is part of the rule options, so tools/tamper reports any
// change to them as lint-weakened, and only the repo owner can sign that off. Each one must still fail the
// grammar: once it is rewritten and signed off, remove it here.
const PENDING = new Set([
	'The Angular CDK is a 1.x foundation that 2.0 retires. Build on the brain building blocks instead.',
	'BrnOverlay is a 1.x foundation that 2.0 retires. Build on the brain building blocks instead.',
	'Compose small building blocks instead of extending a base class.',
	'Return commands from the state model and run them; effect() hides when state changes.',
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
