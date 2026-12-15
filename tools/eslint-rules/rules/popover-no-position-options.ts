import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import { propertyName, unwrap } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-popover-no-position-options"
export const RULE_NAME = 'popover-no-position-options';

const INJECT = 'injectBrnPopover';
const POSITION_KEYS = new Set(['side', 'align']);

function keyOf(property: TSESTree.Property): string | null {
	if (property.key.type === 'Literal') return String(property.key.value);
	return !property.computed && property.key.type === 'Identifier' ? property.key.name : null;
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description: 'Disallow side and align in the options that a spartan library passes to injectBrnPopover()',
		},
		schema: [],
		messages: {
			position:
				'This passes `{{key}}` to injectBrnPopover(). These options win over every config, so no config can change the position. Fix: give `{{key}}` as a default with `provideBrnPopoverConfigLayer()`, or use `injectBrnPopoverWithPosition()` for a position that the component itself needs.',
			unreadable:
				'The options of injectBrnPopover() are not a plain object here. This check cannot see if they hold `side` or `align`. Fix: write the options as an object literal with plain keys in the `injectBrnPopover()` call.',
		},
	},
	defaultOptions: [],
	create(context) {
		const names = new Set([INJECT]);
		return {
			ImportSpecifier(node) {
				const imported = node.imported.type === 'Identifier' ? node.imported.name : node.imported.value;
				if (imported === INJECT) names.add(node.local.name);
			},
			CallExpression(node) {
				const callee = unwrap(node.callee);
				const called =
					callee.type === 'Identifier'
						? names.has(callee.name)
						: callee.type === 'MemberExpression' && propertyName(callee) === INJECT;
				const argument = node.arguments[0];
				if (!called || argument === undefined) return;
				const options = unwrap(argument);
				if (options.type === 'Identifier' && options.name === 'undefined') return;
				if (options.type !== 'ObjectExpression') {
					context.report({ node: argument, messageId: 'unreadable' });
					return;
				}
				for (const property of options.properties) {
					const key = property.type === 'Property' ? keyOf(property) : null;
					if (key === null) context.report({ node: property, messageId: 'unreadable' });
					else if (POSITION_KEYS.has(key)) context.report({ node: property, messageId: 'position', data: { key } });
				}
			},
		};
	},
});
