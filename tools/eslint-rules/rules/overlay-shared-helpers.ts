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

function isDestroyedGuard(node: TSESTree.Statement): boolean {
	if (node.type !== 'IfStatement' || node.alternate !== null) return false;
	const test = unwrap(node.test);
	if (test.type !== 'MemberExpression' || test.computed) return false;
	if (test.property.type !== 'Identifier' || test.property.name !== 'destroyed') return false;
	const exit =
		node.consequent.type === 'BlockStatement' && node.consequent.body.length === 1
			? node.consequent.body[0]
			: node.consequent;
	return exit.type === 'ReturnStatement' && exit.argument === null;
}

function isMixedReadWriteCallback(node: TSESTree.CallExpressionArgument | undefined): boolean {
	if (node === undefined) return false;
	if (node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression' || node.type === 'Identifier') {
		return true;
	}
	if (node.type !== 'ObjectExpression' || node.properties.length !== 1) return false;
	const property = node.properties[0];
	return (
		property.type === 'Property' &&
		!property.computed &&
		property.key.type === 'Identifier' &&
		property.key.name === 'mixedReadWrite'
	);
}

function isAfterNextRender(node: TSESTree.Statement | undefined): boolean {
	if (node === undefined || node.type !== 'ExpressionStatement') return false;
	const call = unwrap(node.expression);
	if (call.type !== 'CallExpression') return false;
	if (call.callee.type !== 'Identifier' || call.callee.name !== 'afterNextRender') return false;
	return isMixedReadWriteCallback(call.arguments[0]);
}

export const rule = ESLintUtils.RuleCreator(() => __filename)<Options, 'focusStaysInside' | 'afterNextRender'>({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow writing out a helper that @spartan-ng/brain/core owns instead of calling it, such as brnFocusStaysInside or brnAfterNextRender',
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
			afterNextRender:
				'This guard schedules a callback after the next render unless the owner is destroyed, the job `brnAfterNextRender` does. A second copy drifts from the one core maintains. Fix: call `brnAfterNextRender({ injector, destroyRef }, then)` from `@spartan-ng/brain/core`.',
		},
	},
	defaultOptions: [{ home: [] }],
	create(context, [{ home }]) {
		if (matchesAny(posixPath(context.filename), home)) return {};
		const source = context.sourceCode;
		function checkStatements(statements: readonly TSESTree.Statement[]): void {
			statements.forEach((statement, index) => {
				if (!isDestroyedGuard(statement) || !isAfterNextRender(statements[index + 1])) return;
				context.report({ node: statement, messageId: 'afterNextRender' });
			});
		}
		return {
			BlockStatement(node): void {
				checkStatements(node.body);
			},
			SwitchCase(node): void {
				checkStatements(node.consequent);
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
