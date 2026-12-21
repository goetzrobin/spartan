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

const MODIFIER_FLAGS: Readonly<Record<string, string>> = {
	Shift: 'shiftKey',
	Control: 'ctrlKey',
	Alt: 'altKey',
	Meta: 'metaKey',
};

function modifierFlag(node: TSESTree.Node | null): string | null {
	if (node === null || node.type !== 'Literal' || typeof node.value !== 'string') return null;
	return Object.hasOwn(MODIFIER_FLAGS, node.value) ? MODIFIER_FLAGS[node.value] : null;
}

function readsFlag(node: TSESTree.Node): string | null {
	const read = unwrap(node);
	if (read.type === 'ArrowFunctionExpression' && read.body.type !== 'BlockStatement') return readsFlag(read.body);
	if (read.type !== 'MemberExpression' || read.computed || read.property.type !== 'Identifier') return null;
	return Object.values(MODIFIER_FLAGS).includes(read.property.name) ? read.property.name : null;
}

function namesModifier(text: string, flag: string): boolean {
	return Object.entries(MODIFIER_FLAGS).some(
		([name, owner]) =>
			owner === flag && [`'${name}'`, `"${name}"`, `\`${name}\``].some((quoted) => text.includes(quoted)),
	);
}

type MessageId = 'focusStaysInside' | 'pointerTypeOf' | 'modifiersOf';

export const rule = ESLintUtils.RuleCreator(() => __filename)<Options, MessageId>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow writing out a helper that @spartan-ng/brain/core owns instead of calling it, such as brnFocusStaysInside, brnPointerTypeOf or brnModifiersOf',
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
			modifiersOf:
				'This code pairs a modifier key name with its keyboard event flag, the list `brnModifiersOf` owns. A second copy drifts from the one core maintains. Fix: call `brnModifiersOf(event)` from `@spartan-ng/brain/core`.',
		},
	},
	defaultOptions: [{ home: [] }],
	create(context, [{ home }]) {
		if (matchesAny(posixPath(context.filename), home)) return {};
		const source = context.sourceCode;
		const pairsFlag = (test: TSESTree.Node, consequent: TSESTree.Node): boolean => {
			const flag = readsFlag(test);
			return flag !== null && namesModifier(source.getText(consequent), flag);
		};
		return {
			ArrayExpression(node): void {
				if (node.elements.length !== 2) return;
				const [name, read] = node.elements;
				if (read === null || read.type === 'SpreadElement') return;
				const flag = modifierFlag(name);
				if (flag !== null && readsFlag(read) === flag) context.report({ node, messageId: 'modifiersOf' });
			},
			IfStatement(node): void {
				if (pairsFlag(node.test, node.consequent)) context.report({ node, messageId: 'modifiersOf' });
			},
			ConditionalExpression(node): void {
				if (pairsFlag(node.test, node.consequent)) context.report({ node, messageId: 'modifiersOf' });
			},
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
