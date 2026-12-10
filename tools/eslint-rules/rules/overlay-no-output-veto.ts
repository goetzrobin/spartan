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
				'cancel() vetoes a decision the engine already made. The engine then reports a change that did not happen. Fix: express the behaviour as model configuration or an event instead of `cancel()`, or report an engine change.',
			subscribe:
				'This subscribes to "{{output}}" from a wrapper. A wrapper that intercepts the engine hides behaviour from the model. Fix: read the state from the model signals instead of `{{output}}.subscribe()`, or report an engine change.',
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
