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

function isPointerType(node: TSESTree.Node): boolean {
	const member = unwrap(node);
	return (
		member.type === 'MemberExpression' &&
		!member.computed &&
		member.property.type === 'Identifier' &&
		member.property.name === 'pointerType'
	);
}

function isPen(node: TSESTree.Node): boolean {
	return node.type === 'Literal' && node.value === 'pen';
}

export const rule = ESLintUtils.RuleCreator(() => __filename)<Options, 'focusStaysInside' | 'pointerTypeOf'>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow writing out a helper that @spartan-ng/brain/core owns instead of calling it, such as brnFocusStaysInside or brnPointerTypeOf',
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
			pointerTypeOf:
				"This expression reads the pen out of a pointer event's pointerType, the parse `brnPointerTypeOf` owns. A second copy drifts from the one core maintains. Fix: call `brnPointerTypeOf(event)` from `@spartan-ng/brain/core` and compare its BrnPointerType.",
		},
	},
	defaultOptions: [{ home: [] }],
	create(context, [{ home }]) {
		if (matchesAny(posixPath(context.filename), home)) return {};
		const source = context.sourceCode;
		return {
			BinaryExpression(node): void {
				if (node.operator !== '===' && node.operator !== '!==') return;
				const reads =
					(isPointerType(node.left) && isPen(node.right)) || (isPen(node.left) && isPointerType(node.right));
				if (reads) context.report({ node, messageId: 'pointerTypeOf' });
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
