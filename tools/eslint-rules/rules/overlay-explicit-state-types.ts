import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-explicit-state-types"
export const RULE_NAME = 'overlay-explicit-state-types';

const LOOSENING = ['Partial', 'DeepPartial'];

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description: 'Disallow optional properties in types named *State: an optional field is a state nobody wrote down',
		},
		schema: [],
		messages: {
			optionalProperty:
				'"{{property}}" is optional in {{type}}. An optional field is a state nobody wrote down. Fix: give it a value in every state (`null` for none), or add a state `kind`.',
			partial:
				'{{type}} uses {{helper}}, which makes every field optional. An optional field is a state nobody wrote down. Fix: spell the fields out instead of `{{helper}}<...>`.',
		},
	},
	defaultOptions: [],
	create(context) {
		const stack: string[] = [];

		function enter(node: TSESTree.TSTypeAliasDeclaration | TSESTree.TSInterfaceDeclaration): void {
			if (node.id.name.endsWith('State')) stack.push(node.id.name);
		}

		function leave(node: TSESTree.TSTypeAliasDeclaration | TSESTree.TSInterfaceDeclaration): void {
			if (node.id.name.endsWith('State')) stack.pop();
		}

		return {
			TSTypeAliasDeclaration: enter,
			'TSTypeAliasDeclaration:exit': leave,
			TSInterfaceDeclaration: enter,
			'TSInterfaceDeclaration:exit': leave,
			TSPropertySignature(node) {
				const type = stack.at(-1);
				if (type === undefined || !node.optional) return;
				context.report({
					node: node.key,
					messageId: 'optionalProperty',
					data: { property: context.sourceCode.getText(node.key), type },
				});
			},
			TSMappedType(node) {
				const type = stack.at(-1);
				if (type === undefined || node.optional === undefined || node.optional === false || node.optional === '-') {
					return;
				}
				context.report({ node, messageId: 'partial', data: { type, helper: 'an optional mapped type' } });
			},
			TSTypeReference(node) {
				const type = stack.at(-1);
				if (type === undefined || node.typeName.type !== 'Identifier') return;
				if (!LOOSENING.includes(node.typeName.name)) return;
				context.report({ node, messageId: 'partial', data: { type, helper: node.typeName.name } });
			},
		};
	},
});
