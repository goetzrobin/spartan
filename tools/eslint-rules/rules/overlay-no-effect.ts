import { ESLintUtils } from '@typescript-eslint/utils';
import { angularCallNames, calledName } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-no-effect"
export const RULE_NAME = 'overlay-no-effect';

const EFFECTS = ['effect', 'afterRenderEffect'];

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Disallow effect() and afterRenderEffect(): a side effect that replays a signal change hides when state changes and who sent an event',
		},
		schema: [],
		messages: {
			effect:
				'{{name}}() runs when a signal changes. State flows through it unseen, for example a parent signal replayed as sends by child effects. Fix: return commands from the model `update` and run them instead of calling `{{name}}()`.',
		},
	},
	defaultOptions: [],
	create(context) {
		let names = new Map<string, string>();
		return {
			Program(program) {
				names = new Map();
				for (const effect of EFFECTS) {
					for (const local of angularCallNames(program, [effect])) names.set(local, effect);
				}
			},
			CallExpression(node) {
				const name = calledName(node);
				const effect = name === null ? undefined : names.get(name);
				if (effect === undefined) return;
				context.report({ node, messageId: 'effect', data: { name: effect } });
			},
		};
	},
});
