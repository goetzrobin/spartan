import { readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { fenceProblems, interpolate } from '../../../fence/fence-message.mjs';

// Every lint rule message is a fence message: `<what>. <why>. Fix: <step>` (tools/fence/fence-message.mjs).

const RULES_DIR = path.resolve(import.meta.dirname, '..');
const ruleFiles = readdirSync(RULES_DIR).filter((file) => file.endsWith('.ts') && file !== 'overlay-utils.ts');

interface RuleModule {
	rule: { meta: { messages: Record<string, string> } };
}

describe('lint rule messages follow the fence-message grammar', () => {
	it('finds every rule', () => {
		expect(ruleFiles.length).toBeGreaterThanOrEqual(19);
	});

	for (const file of ruleFiles) {
		it(file, async () => {
			const { rule } = (await import(path.join(RULES_DIR, file))) as RuleModule;
			const messages = Object.entries(rule.meta.messages);
			expect(messages.length).toBeGreaterThan(0);
			const problems = messages.flatMap(([id, template]) =>
				fenceProblems(interpolate(template)).map((problem) => `${id}: ${problem}`),
			);
			expect(problems).toEqual([]);
		});
	}
});
