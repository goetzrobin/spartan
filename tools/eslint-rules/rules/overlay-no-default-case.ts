import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import { unwrap } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-no-default-case"
export const RULE_NAME = 'overlay-no-default-case';

type Options = [{ discriminants?: string[] }];

function discriminantName(node: TSESTree.Expression): string | null {
	const value = unwrap(node);
	if (value.type === 'Identifier') return value.name;
	if (value.type !== 'MemberExpression') return null;
	if (!value.computed && value.property.type === 'Identifier') return value.property.name;
	if (value.computed && value.property.type === 'Literal' && typeof value.property.value === 'string') {
		return value.property.value;
	}
	return null;
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow a default clause in a switch over a state kind or an event type, so every member is decided by name',
		},
		schema: [
			{
				type: 'object',
				properties: { discriminants: { type: 'array', items: { type: 'string' } } },
				additionalProperties: false,
			},
		],
		messages: {
			defaultCase:
				'This switch over "{{name}}" has a default clause. A new {{name}} would be handled without anyone deciding how. Fix: replace `default:` with a `case` for every member.',
		},
	},
	defaultOptions: [{}] as Options,
	create(context, [options]) {
		const discriminants = options.discriminants ?? ['kind', 'type'];
		return {
			SwitchStatement(node) {
				const name = discriminantName(node.discriminant);
				if (name === null || !discriminants.includes(name)) return;
				const fallback = node.cases.find((clause) => clause.test === null);
				if (fallback) context.report({ node: fallback, messageId: 'defaultCase', data: { name } });
			},
		};
	},
});
