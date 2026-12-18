import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import { matchesAny, posixPath, unwrap } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-shared-helpers"
export const RULE_NAME = 'overlay-shared-helpers';

type Options = [{ home: string[] }];

function lastOperand(node: TSESTree.Expression): TSESTree.Expression {
	return node.type === 'LogicalExpression' && node.operator === '&&' ? lastOperand(node.right) : node;
}

function isRelatedTarget(node: TSESTree.Node): boolean {
	const member = unwrap(node);
	return (
		member.type === 'MemberExpression' &&
		!member.computed &&
		member.property.type === 'Identifier' &&
		member.property.name === 'relatedTarget'
	);
}

function containsArgument(node: TSESTree.Node): TSESTree.Node | null {
	const call = unwrap(node);
	if (call.type !== 'CallExpression' || call.arguments.length !== 1) return null;
	const callee = call.callee;
	if (callee.type !== 'MemberExpression' || callee.computed) return null;
	if (callee.property.type !== 'Identifier' || callee.property.name !== 'contains') return null;
	return call.arguments[0];
}

function isLiteral(node: TSESTree.Node, value: string | null): boolean {
	return node.type === 'Literal' && node.value === value;
}

function isUndefined(node: TSESTree.Node): boolean {
	return node.type === 'Identifier' && node.name === 'undefined';
}

function emptyChecks(node: TSESTree.Expression, value: string, text: (node: TSESTree.Node) => string): string[] | null {
	if (node.type === 'LogicalExpression' && node.operator === '||') {
		const left = emptyChecks(node.left, value, text);
		const right = emptyChecks(node.right, value, text);
		return left === null || right === null ? null : [...left, ...right];
	}
	if (node.type !== 'BinaryExpression' || node.operator !== '===') return null;
	const other = text(node.left) === value ? node.right : text(node.right) === value ? node.left : null;
	if (other === null) return null;
	if (isLiteral(other, null)) return ['null'];
	if (isLiteral(other, '')) return ['empty'];
	if (isUndefined(other)) return ['undefined'];
	return null;
}

function isOptionalId(node: TSESTree.ConditionalExpression, text: (node: TSESTree.Node) => string): boolean {
	if (!isUndefined(node.consequent)) return false;
	const value = text(node.alternate);
	const checks = emptyChecks(node.test, value, text);
	return checks !== null && checks.includes('null') && checks.includes('empty');
}

export const rule = ESLintUtils.RuleCreator(() => __filename)<Options, 'focusStaysInside' | 'optionalId'>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow writing out a helper that @spartan-ng/brain/core owns instead of calling it, such as brnFocusStaysInside or brnOptionalId',
		},
		schema: [
			{
				type: 'object',
				properties: { home: { type: 'array', items: { type: 'string' } } },
				required: ['home'],
				additionalProperties: false,
			},
		],
		messages: {
			focusStaysInside:
				'This expression asks whether focus moved to a node inside an element, the question `brnFocusStaysInside` answers. A second copy drifts from the one core maintains. Fix: call `brnFocusStaysInside(host, event)` from `@spartan-ng/brain/core`.',
			optionalId:
				"This expression turns null or '' into undefined and keeps any other string, the transform `brnOptionalId` is. A second copy drifts from the one core maintains. Fix: call `brnOptionalId(value)` from `@spartan-ng/brain/core`.",
		},
	},
	defaultOptions: [{ home: [] }],
	create(context, [{ home }]) {
		if (matchesAny(posixPath(context.filename), home)) return {};
		const source = context.sourceCode;
		const text = (node: TSESTree.Node): string => source.getText(node);
		return {
			ConditionalExpression(node): void {
				if (isOptionalId(node, text)) context.report({ node, messageId: 'optionalId' });
			},
			LogicalExpression(node): void {
				if (node.operator !== '&&') return;
				const guard = unwrap(lastOperand(node.left));
				if (guard.type !== 'BinaryExpression' || guard.operator !== 'instanceof') return;
				if (guard.right.type !== 'Identifier' || guard.right.name !== 'Node') return;
				if (!isRelatedTarget(guard.left)) return;
				const argument = containsArgument(node.right);
				if (argument === null || source.getText(argument) !== source.getText(guard.left)) return;
				context.report({ node, messageId: 'focusStaysInside' });
			},
		};
	},
});
