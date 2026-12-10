import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-shared-vocabulary"
export const RULE_NAME = 'overlay-shared-vocabulary';

interface Vocabulary {
	name: string;
	importFrom: string;
	members: string[];
	home?: string;
}

type Options = [{ vocabularies: Vocabulary[] }];

function literalMembers(node: TSESTree.TSUnionType): Set<string> {
	const members = new Set<string>();
	for (const type of node.types) {
		if (type.type === 'TSLiteralType' && type.literal.type === 'Literal' && typeof type.literal.value === 'string') {
			members.add(type.literal.value);
		}
	}
	return members;
}

export const rule = ESLintUtils.RuleCreator(() => __filename)<Options, 'spelledOut'>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow a union that spells out every member of a shared vocabulary instead of referring to the shared type',
		},
		schema: [
			{
				type: 'object',
				properties: {
					vocabularies: {
						type: 'array',
						items: {
							type: 'object',
							properties: {
								name: { type: 'string' },
								importFrom: { type: 'string' },
								members: { type: 'array', items: { type: 'string' }, minItems: 2 },
								home: { type: 'string' },
							},
							required: ['name', 'importFrom', 'members'],
							additionalProperties: false,
						},
					},
				},
				required: ['vocabularies'],
				additionalProperties: false,
			},
		],
		messages: {
			spelledOut:
				'This union spells out {{name}} ({{members}}). A concept has one definition, and a copy drifts from it. Fix: use `{{name}}` from `{{importFrom}}`, and add further members with `{{name}} | ...`.',
		},
	},
	defaultOptions: [{ vocabularies: [] }],
	create(context, [{ vocabularies }]) {
		const filename = context.filename.replace(/\\/g, '/');
		const active = vocabularies.filter((vocabulary) => !vocabulary.home || !new RegExp(vocabulary.home).test(filename));
		if (active.length === 0) return {};
		return {
			TSUnionType(node): void {
				const members = literalMembers(node);
				for (const vocabulary of active) {
					if (!vocabulary.members.every((member) => members.has(member))) continue;
					context.report({
						node,
						messageId: 'spelledOut',
						data: {
							name: vocabulary.name,
							importFrom: vocabulary.importFrom,
							members: vocabulary.members.map((member) => `'${member}'`).join(' | '),
						},
					});
				}
			},
		};
	},
});
