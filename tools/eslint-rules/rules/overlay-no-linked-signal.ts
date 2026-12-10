import { ESLintUtils } from '@typescript-eslint/utils';
import { angularCallNames, calledName, isModuleLevelValue } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-no-linked-signal"
export const RULE_NAME = 'overlay-no-linked-signal';

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow linkedSignal(): a writable value that resets only when it is read, so it can hold a stale value',
		},
		schema: [],
		messages: {
			linkedSignal:
				'linkedSignal() is hidden mutable state. It can be written and only recomputes when read, so it can hold a stale value. Fix: keep the value in the model state, or derive it with `computed()`.',
		},
	},
	defaultOptions: [],
	create(context) {
		let names = new Set<string>();
		return {
			Program(program) {
				names = angularCallNames(program, ['linkedSignal']);
			},
			CallExpression(node) {
				const name = calledName(node);
				if (name === null || !names.has(name) || isModuleLevelValue(node)) return;
				context.report({ node, messageId: 'linkedSignal' });
			},
		};
	},
});
