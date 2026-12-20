import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import { matchesAny, posixPath, unwrap } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-shared-helpers"
export const RULE_NAME = 'overlay-shared-helpers';

type Options = [{ home: string[] }];
type MessageId = 'focusStaysInside' | 'optionalBoolean' | 'booleanOrTrue' | 'booleanAttribute';
type SameText = (a: TSESTree.Node, b: TSESTree.Node) => boolean;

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

function isNullish(node: TSESTree.Node): boolean {
	const value = unwrap(node);
	return (
		(value.type === 'Identifier' && value.name === 'undefined') ||
		(value.type === 'Literal' && value.raw === 'null') ||
		(value.type === 'UnaryExpression' && value.operator === 'void')
	);
}

function nullishSubject(node: TSESTree.Node, negated: boolean, same: SameText): TSESTree.Node | null {
	const test = unwrap(node);
	if (test.type === 'LogicalExpression') {
		if (test.operator !== (negated ? '&&' : '||')) return null;
		const left = nullishSubject(test.left, negated, same);
		const right = nullishSubject(test.right, negated, same);
		return left !== null && right !== null && same(left, right) ? left : null;
	}
	if (test.type !== 'BinaryExpression' || test.left.type === 'PrivateIdentifier') return null;
	if (!(negated ? ['!==', '!='] : ['===', '==']).includes(test.operator)) return null;
	if (isNullish(test.right)) return test.left;
	return isNullish(test.left) ? test.right : null;
}

function booleanAttributeArgument(node: TSESTree.Node): TSESTree.Node | null {
	const call = unwrap(node);
	if (call.type !== 'CallExpression' || call.arguments.length !== 1) return null;
	if (call.callee.type !== 'Identifier' || call.callee.name !== 'booleanAttribute') return null;
	return call.arguments[0];
}

function guardsBooleanAttribute(guard: TSESTree.Node, call: TSESTree.Node, negated: boolean, same: SameText): boolean {
	const argument = booleanAttributeArgument(call);
	const subject = argument === null ? null : nullishSubject(guard, negated, same);
	return argument !== null && subject !== null && same(argument, subject);
}

export const rule = ESLintUtils.RuleCreator(() => __filename)<Options, MessageId>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow writing out a helper that @spartan-ng/brain/core owns instead of calling it, such as brnFocusStaysInside or brnOptionalBoolean',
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
			optionalBoolean:
				'This expression maps null and undefined to undefined and the rest through `booleanAttribute`, which is `brnOptionalBoolean`. A second copy drifts from the one core maintains. Fix: use `brnOptionalBoolean` from `@spartan-ng/brain/core` as the transform.',
			booleanOrTrue:
				'This expression maps null and undefined to true and the rest through `booleanAttribute`, which is `brnBooleanOrTrue`. A second copy drifts from the one core maintains. Fix: use `brnBooleanOrTrue` from `@spartan-ng/brain/core` as the transform.',
			booleanAttribute:
				'This guard repeats what `booleanAttribute` already does for null and undefined. A second guard drifts from the one Angular maintains. Fix: use `booleanAttribute` itself as the transform.',
		},
	},
	defaultOptions: [{ home: [] }],
	create(context, [{ home }]) {
		if (matchesAny(posixPath(context.filename), home)) return {};
		const source = context.sourceCode;
		const same: SameText = (a, b) => source.getText(a) === source.getText(b);
		return {
			ConditionalExpression(node): void {
				const unset = isNullish(node.consequent) && guardsBooleanAttribute(node.test, node.alternate, false, same);
				const set = isNullish(node.alternate) && guardsBooleanAttribute(node.test, node.consequent, true, same);
				if (unset || set) context.report({ node, messageId: 'optionalBoolean' });
			},
			LogicalExpression(node): void {
				if (node.operator === '||' && guardsBooleanAttribute(node.left, node.right, false, same)) {
					context.report({ node, messageId: 'booleanOrTrue' });
					return;
				}
				if (node.operator === '&&' && guardsBooleanAttribute(node.left, node.right, true, same)) {
					context.report({ node, messageId: 'booleanAttribute' });
					return;
				}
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
