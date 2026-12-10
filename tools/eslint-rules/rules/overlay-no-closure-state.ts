import { ESLintUtils } from '@typescript-eslint/utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-no-closure-state"
export const RULE_NAME = 'overlay-no-closure-state';

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow let/var variables that a nested function reassigns: that is instance state hidden in a closure',
		},
		schema: [],
		messages: {
			closureState:
				'"{{name}}" is reassigned from a nested function. That is state hidden in a closure, which the model cannot see or replay. Fix: move `{{name}}` into the model state and change it with an event.',
		},
	},
	defaultOptions: [],
	create(context) {
		return {
			VariableDeclaration(node) {
				if (node.kind !== 'let' && node.kind !== 'var') return;
				if (node.parent.type === 'Program' || node.parent.type === 'ExportNamedDeclaration') return;
				for (const variable of context.sourceCode.getDeclaredVariables(node)) {
					const home = variable.scope.variableScope;
					const escapes = variable.references.some(
						(reference) => reference.isWrite() && !reference.init && reference.from.variableScope !== home,
					);
					if (!escapes) continue;
					const identifier = variable.identifiers[0];
					if (!identifier) continue;
					context.report({ node: identifier, messageId: 'closureState', data: { name: variable.name } });
				}
			},
		};
	},
});
