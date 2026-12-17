import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import { angularCallNames, calledName, unwrap } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-no-signal-fields"
export const RULE_NAME = 'overlay-no-signal-fields';

function memberName(node: TSESTree.Node): string {
	if (node.type === 'Identifier') return node.name;
	if (node.type === 'PrivateIdentifier') return `#${node.name}`;
	return '?';
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow writable signal() class fields: a writable signal is mutable state, the same as a mutable field',
		},
		schema: [],
		messages: {
			signalField:
				'"{{name}}" is a writable signal field. A writable signal is mutable state outside the model. Fix: keep the value in the model state, or derive it with `computed()`.',
		},
	},
	defaultOptions: [],
	create(context) {
		let names = new Set<string>();

		function isSignalCall(value: TSESTree.Node | null | undefined): boolean {
			if (!value) return false;
			const call = unwrap(value);
			if (call.type !== 'CallExpression') return false;
			const name = calledName(call);
			return name !== null && names.has(name);
		}

		return {
			Program(program) {
				names = angularCallNames(program, ['signal']);
			},
			PropertyDefinition(node) {
				if (!isSignalCall(node.value)) return;
				context.report({ node: node.key, messageId: 'signalField', data: { name: memberName(node.key) } });
			},
			AssignmentExpression(node) {
				const target = node.left;
				if (target.type !== 'MemberExpression' || target.object.type !== 'ThisExpression') return;
				if (!isSignalCall(node.right)) return;
				context.report({
					node: target.property,
					messageId: 'signalField',
					data: { name: memberName(target.property) },
				});
			},
		};
	},
});
