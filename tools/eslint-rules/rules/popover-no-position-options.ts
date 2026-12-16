import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import { propertyName, unwrap } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-popover-no-position-options"
export const RULE_NAME = 'popover-no-position-options';

const INJECT = 'injectBrnPopover';
const INJECT_WITH_POSITION = 'injectBrnPopoverWithPosition';
const TRACKED = new Set([INJECT, INJECT_WITH_POSITION]);
const POSITION_KEYS = new Set(['side', 'align']);

type Names = ReadonlyMap<string, string>;

function keyOf(property: TSESTree.Property): string | null {
	if (property.key.type === 'Literal') return String(property.key.value);
	return !property.computed && property.key.type === 'Identifier' ? property.key.name : null;
}

function nameOf(node: TSESTree.Identifier | TSESTree.StringLiteral): string {
	return node.type === 'Identifier' ? node.name : node.value;
}

/** The tracked function that an expression can evaluate to, through local names, members and conditions. */
function trackedFunction(expression: TSESTree.Node, names: Names): string | null {
	const node = unwrap(expression);
	switch (node.type) {
		case 'Identifier':
			return names.get(node.name) ?? null;
		case 'MemberExpression': {
			const name = propertyName(node);
			return name !== null && TRACKED.has(name) ? name : null;
		}
		case 'ConditionalExpression':
			return trackedFunction(node.consequent, names) ?? trackedFunction(node.alternate, names);
		case 'LogicalExpression':
			return trackedFunction(node.left, names) ?? trackedFunction(node.right, names);
		default:
			return null;
	}
}

interface TrackedCall {
	readonly name: string;
	readonly options: TSESTree.Node | undefined;
}

/** A call of a tracked function, also through `.call()` and `.apply()`, with its first argument. */
function trackedCall(node: TSESTree.CallExpression, names: Names): TrackedCall | null {
	const direct = trackedFunction(node.callee, names);
	if (direct !== null) return { name: direct, options: node.arguments[0] };
	const callee = unwrap(node.callee);
	if (callee.type !== 'MemberExpression') return null;
	const method = propertyName(callee);
	const name = method === 'call' || method === 'apply' ? trackedFunction(callee.object, names) : null;
	if (name === null) return null;
	const list = node.arguments[1];
	if (method === 'call' || list?.type !== 'ArrayExpression') return { name, options: list };
	return { name, options: list.elements[0] ?? undefined };
}

/** The `options` object in `popover.addOverride({ options: { ... } }, element)`, when it is written there. */
function overrideOptions(node: TSESTree.CallExpression): TSESTree.ObjectExpression | null {
	const callee = unwrap(node.callee);
	if (callee.type !== 'MemberExpression' || propertyName(callee) !== 'addOverride') return null;
	const override = node.arguments[0];
	if (override?.type !== 'ObjectExpression') return null;
	for (const property of override.properties) {
		if (property.type !== 'Property' || keyOf(property) !== 'options') continue;
		const options = unwrap(property.value);
		return options.type === 'ObjectExpression' ? options : null;
	}
	return null;
}

/**
 * The rule follows names inside one file. It does not see a function that:
 * - is passed as an argument, stored in an object or an array, or wrapped in another function;
 * - gets a new name by destructuring a namespace: `const { injectBrnPopover: make } = popover`;
 * - is assigned after the declaration: `let make; make = injectBrnPopover`;
 * - is called through a sequence, `(0, injectBrnPopover)(...)`, or through `.bind()`.
 *
 * It also does not see options that `addOverride()` gets from a variable or from a cast: `addOverride({ ... } as O)`.
 */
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
				'This sets `{{key}}` in the options of a popover. These options win over every config, so no config can change the position. Fix: give `{{key}}` as a default with `provideBrnPopoverConfigLayer()`, or, only in a brain primitive that needs its own position, use `injectBrnPopoverWithPosition()`.',
			unreadable:
				'The options of injectBrnPopover() are not a plain object here. This check cannot see if they hold `side` or `align`. Fix: write the options as an object literal with plain keys in the `injectBrnPopover()` call.',
			helm: 'injectBrnPopoverWithPosition() switches off the general popover config for its keys. Only a brain primitive may do that. Fix: give the position as a default with `provideBrnPopoverConfigLayer()`.',
			renamed:
				'This exports `{{name}}` under another name. This check cannot find the calls of that name in other files. Fix: export `{{name}}` under its own name.',
		},
	},
	defaultOptions: [],
	create(context) {
		const names = new Map([...TRACKED].map((name) => [name, name]));
		const isHelm = context.filename.replaceAll('\\', '/').includes('/libs/helm/');

		function checkOptions(argument: TSESTree.Node): void {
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
		}

		return {
			ImportSpecifier(node) {
				const imported = nameOf(node.imported);
				if (TRACKED.has(imported)) names.set(node.local.name, imported);
			},
			VariableDeclarator(node) {
				const name = node.init && node.id.type === 'Identifier' ? trackedFunction(node.init, names) : null;
				if (name !== null && node.id.type === 'Identifier') names.set(node.id.name, name);
			},
			ExportSpecifier(node) {
				const name = names.get(nameOf(node.local));
				if (name !== undefined && nameOf(node.exported) !== name) {
					context.report({ node, messageId: 'renamed', data: { name } });
				}
			},
			CallExpression(node) {
				const call = trackedCall(node, names);
				if (call?.name === INJECT_WITH_POSITION) {
					if (isHelm) context.report({ node, messageId: 'helm' });
					return;
				}
				const options = call?.options ?? overrideOptions(node);
				if (options) checkOptions(options);
			},
		};
	},
});
