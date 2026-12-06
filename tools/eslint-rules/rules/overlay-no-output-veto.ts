import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import { memberChain, propertyName, unwrap } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-no-output-veto"
export const RULE_NAME = 'overlay-no-output-veto';

export const ENGINE_OUTPUTS = ['openChange', 'openChangeDetails', 'openChangeComplete'];
const OBSERVABLE_ADAPTERS = ['outputToObservable', 'toObservable', 'outputFromObservable'];

function engineOutput(node: TSESTree.Node): string | null {
	const { members } = memberChain(node);
	const last = members.at(-1);
	const name = last ? propertyName(last) : null;
	return name !== null && ENGINE_OUTPUTS.includes(name) ? name : null;
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow cancelling an open change and subscribing to the outputs of a popover from code that wraps it',
		},
		schema: [],
		messages: {
			cancel:
				'cancel() vetoes a decision the engine already made. Express the behaviour as model configuration or as an event; if the engine cannot express it, report that as an engine change.',
			subscribe:
				'Subscribing to "{{output}}" intercepts the engine from a wrapper. Read state from the model through signals; if the engine cannot express the behaviour, report that as an engine change.',
		},
	},
	defaultOptions: [],
	create(context) {
		return {
			CallExpression(node) {
				const callee = unwrap(node.callee);
				if (callee.type === 'Identifier' && OBSERVABLE_ADAPTERS.includes(callee.name)) {
					const argument = node.arguments[0];
					const output = argument ? engineOutput(argument) : null;
					if (output !== null) context.report({ node, messageId: 'subscribe', data: { output } });
					return;
				}
				if (callee.type !== 'MemberExpression') return;
				const name = propertyName(callee);
				if (name === 'cancel' && node.arguments.length === 0) {
					context.report({ node, messageId: 'cancel' });
					return;
				}
				if (name !== 'subscribe') return;
				const output = engineOutput(callee.object);
				if (output !== null) context.report({ node, messageId: 'subscribe', data: { output } });
			},
		};
	},
});
