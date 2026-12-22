import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-next-effect-needs-reason"
export const RULE_NAME = 'next-effect-needs-reason';

const REASON = /^\s*effect: \S/;

const BODIES = new Set(['BlockStatement', 'Program', 'ClassBody', 'StaticBlock']);

function statementOf(node: TSESTree.Node): TSESTree.Node {
	let current: TSESTree.Node = node;
	while (current.parent !== undefined && !BODIES.has(current.parent.type)) current = current.parent;
	return current;
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow effect() in a -next library; a spec file may call it to play an app, with a comment that says why',
		},
		schema: [],
		messages: {
			forbidden:
				'effect() is not allowed in a -next library. It hides when state changes. Fix: return a command from `update` in the state model and let the runner execute it.',
			needsReason:
				'This effect() has no comment that says why the test needs it. A spec may call effect() only to play an app that does. Fix: put `// effect: <why this test needs one>` on the line above it.',
		},
	},
	defaultOptions: [],
	create(context) {
		const spec = context.filename.endsWith('.spec.ts');
		return {
			"CallExpression[callee.name='effect']"(node: TSESTree.CallExpression) {
				if (!spec) {
					context.report({ node, messageId: 'forbidden' });
					return;
				}
				const comments = [node, statementOf(node)].flatMap((target) => context.sourceCode.getCommentsBefore(target));
				const reasoned = comments.some(
					(comment) => REASON.test(comment.value) && comment.loc.end.line >= node.loc.start.line - 1,
				);
				if (!reasoned) context.report({ node, messageId: 'needsReason' });
			},
		};
	},
});
