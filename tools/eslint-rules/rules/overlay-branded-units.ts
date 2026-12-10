import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-branded-units"
export const RULE_NAME = 'overlay-branded-units';

const UNIT_NAME = /^(?:delay|timeout|duration|offset|ms|px)$|(?:Delay|Timeout|Duration|Offset|Ms|Px)$/;

function keyName(node: TSESTree.PropertyName): string | null {
	if (node.type === 'Identifier') return node.name;
	if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
	return null;
}

function hasRawNumber(type: TSESTree.TypeNode): boolean {
	if (type.type === 'TSNumberKeyword') return true;
	if (type.type === 'TSUnionType') return type.types.some(hasRawNumber);
	if (type.type === 'TSTypeOperator' && type.typeAnnotation) return hasRawNumber(type.typeAnnotation);
	return false;
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'suggestion',
		docs: {
			description:
				'Require the BrnMs / BrnPx brands for durations and pixel offsets in model types instead of a raw number',
		},
		schema: [],
		messages: {
			rawUnit:
				'"{{name}}" is typed as a raw number. A raw number does not say whether it holds milliseconds or pixels, so units can be mixed unseen. Fix: type it `BrnMs` or `BrnPx` from `@spartan-ng/brain/core` and build it with `brnMs()` / `brnPx()`.',
		},
	},
	defaultOptions: [],
	create(context) {
		return {
			TSPropertySignature(node) {
				const name = keyName(node.key);
				const type = node.typeAnnotation?.typeAnnotation;
				if (name === null || !type || !UNIT_NAME.test(name) || !hasRawNumber(type)) return;
				context.report({ node: node.key, messageId: 'rawUnit', data: { name } });
			},
		};
	},
});
