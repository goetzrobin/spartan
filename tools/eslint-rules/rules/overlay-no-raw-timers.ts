import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import { matchesAny } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-no-raw-timers"
export const RULE_NAME = 'overlay-no-raw-timers';

export const TIMER_FUNCTIONS = [
	'setTimeout',
	'clearTimeout',
	'setInterval',
	'clearInterval',
	'requestAnimationFrame',
	'cancelAnimationFrame',
];

type Options = [{ allow?: string[]; functions?: string[] }];

function isValueUse(node: TSESTree.Identifier): boolean {
	const parent = node.parent;
	switch (parent.type) {
		case 'MemberExpression': {
			return parent.property === node ? !parent.computed : true;
		}
		case 'Property': {
			return parent.value === node || parent.shorthand;
		}
		case 'TSTypeQuery':
		case 'TSQualifiedName':
		case 'TSTypeReference':
		case 'PropertyDefinition':
		case 'MethodDefinition':
		case 'TSPropertySignature':
		case 'TSMethodSignature':
		case 'ImportSpecifier':
		case 'ExportSpecifier':
		case 'FunctionDeclaration':
		case 'VariableDeclarator': {
			return parent.type === 'VariableDeclarator' && parent.init === node;
		}
		default: {
			return true;
		}
	}
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow setTimeout, setInterval, requestAnimationFrame and their cancel functions outside the files that run model commands',
		},
		schema: [
			{
				type: 'object',
				properties: {
					allow: { type: 'array', items: { type: 'string' } },
					functions: { type: 'array', items: { type: 'string' } },
				},
				additionalProperties: false,
			},
		],
		messages: {
			rawTimer:
				'{{name}} keeps time outside the model. The model cannot see or cancel a timer it did not start. Fix: return a `start-timer` / `cancel-timer` command from the model and let the runner execute it.',
		},
	},
	defaultOptions: [{}] as Options,
	create(context, [options]) {
		if (matchesAny(context.filename, options.allow ?? [])) return {};
		const functions = options.functions ?? TIMER_FUNCTIONS;
		return {
			Identifier(node) {
				if (!functions.includes(node.name) || !isValueUse(node)) return;
				context.report({ node, messageId: 'rawTimer', data: { name: node.name } });
			},
		};
	},
});
