import { ESLintUtils, type TSESLint, type TSESTree } from '@typescript-eslint/utils';
import { TIMER_FUNCTIONS } from './overlay-no-raw-timers';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-pure-model"
export const RULE_NAME = 'overlay-pure-model';

export const PURE_ENTRY_POINT = '@spartan-ng/brain/core/pure';

const AMBIENT_GLOBALS = [
	'document',
	'window',
	'globalThis',
	'self',
	'navigator',
	'location',
	'localStorage',
	'sessionStorage',
	'getComputedStyle',
	'matchMedia',
	'queueMicrotask',
	...TIMER_FUNCTIONS,
];
const CLOCKS: Record<string, string[]> = {
	Date: ['now'],
	performance: ['now'],
	Math: ['random'],
	crypto: ['randomUUID', 'getRandomValues'],
};
const DOM_TYPES = [
	'Node',
	'Element',
	'Document',
	'DocumentFragment',
	'ShadowRoot',
	'Window',
	'EventTarget',
	'Event',
	'UIEvent',
	'MouseEvent',
	'PointerEvent',
	'KeyboardEvent',
	'FocusEvent',
	'TouchEvent',
	'WheelEvent',
	'InputEvent',
	'AnimationEvent',
	'TransitionEvent',
	'DOMRect',
	'DOMRectReadOnly',
	'CSSStyleDeclaration',
	'Animation',
	'Range',
	'Selection',
	'NodeList',
	'HTMLCollection',
	'MutationObserver',
	'ResizeObserver',
	'IntersectionObserver',
];

function isDomType(name: string): boolean {
	return DOM_TYPES.includes(name) || /^(HTML|SVG)\w*Element$/.test(name);
}

function isReference(node: TSESTree.Identifier): boolean {
	const parent = node.parent;
	if (parent.type === 'MemberExpression') return parent.object === node || parent.computed;
	if (parent.type === 'Property') return parent.value === node || parent.shorthand;
	return ![
		'TSQualifiedName',
		'TSTypeReference',
		'PropertyDefinition',
		'MethodDefinition',
		'TSPropertySignature',
		'TSMethodSignature',
		'ImportSpecifier',
		'ExportSpecifier',
		'TSTypeQuery',
	].includes(parent.type);
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Keep model files pure: no Angular, no DOM, no clocks, no timers, and no value imports from outside the model directory except from @spartan-ng/brain/core/pure',
		},
		schema: [],
		messages: {
			angularImport:
				'A model imports "{{source}}". A model is plain data and pure functions, testable without Angular. Fix: remove the import of `{{source}}` and pass what the model needs in the event or the context.',
			outsideImport:
				'A model imports a value from "{{source}}". A model may only import values from its own model directory and from `@spartan-ng/brain/core/pure`. Fix: move the value into the `model/` directory or, when several models need it, into `libs/brain/core/pure`, or use `import type` for a type.',
			ambient:
				'A model reads "{{name}}". A pure model depends only on its inputs. Fix: pass `{{name}}` in the event or the context.',
			clock:
				'A model calls {{name}}. A pure model depends only on its inputs. Fix: pass the time in the event instead of calling `{{name}}`.',
			domType:
				'A model depends on the DOM type "{{name}}". A model is plain data, testable without a DOM. Fix: describe what happened with plain data instead of `{{name}}`.',
		},
	},
	defaultOptions: [],
	create(context) {
		function declaredHere(node: TSESTree.Node, name: string): boolean {
			let scope: TSESLint.Scope.Scope | null = context.sourceCode.getScope(node);
			while (scope) {
				const variable = scope.set.get(name);
				if (variable && variable.defs.length > 0) return true;
				scope = scope.upper;
			}
			return false;
		}

		function checkSource(
			node: TSESTree.ImportDeclaration | TSESTree.ExportNamedDeclaration | TSESTree.ExportAllDeclaration,
			typeOnly: boolean,
		): void {
			const source = node.source?.value;
			if (typeof source !== 'string') return;
			if (source === '@angular' || source.startsWith('@angular/')) {
				context.report({ node, messageId: 'angularImport', data: { source } });
				return;
			}
			const local = (source.startsWith('./') && !source.slice(2).includes('/')) || source === PURE_ENTRY_POINT;
			if (!local && !typeOnly) context.report({ node, messageId: 'outsideImport', data: { source } });
		}

		return {
			ImportDeclaration(node) {
				const typeOnly =
					node.importKind === 'type' ||
					(node.specifiers.length > 0 &&
						node.specifiers.every(
							(specifier) => specifier.type === 'ImportSpecifier' && specifier.importKind === 'type',
						));
				checkSource(node, typeOnly);
			},
			ExportNamedDeclaration(node) {
				checkSource(node, node.exportKind === 'type');
			},
			ExportAllDeclaration(node) {
				checkSource(node, node.exportKind === 'type');
			},
			ImportExpression(node) {
				context.report({ node, messageId: 'outsideImport', data: { source: context.sourceCode.getText(node.source) } });
			},
			Identifier(node) {
				if (!AMBIENT_GLOBALS.includes(node.name) || !isReference(node) || declaredHere(node, node.name)) return;
				context.report({ node, messageId: 'ambient', data: { name: node.name } });
			},
			MemberExpression(node) {
				if (node.object.type !== 'Identifier' || node.property.type !== 'Identifier' || node.computed) return;
				if (!CLOCKS[node.object.name]?.includes(node.property.name)) return;
				context.report({ node, messageId: 'clock', data: { name: `${node.object.name}.${node.property.name}` } });
			},
			NewExpression(node) {
				if (node.callee.type !== 'Identifier' || node.callee.name !== 'Date' || node.arguments.length > 0) return;
				context.report({ node, messageId: 'clock', data: { name: 'new Date()' } });
			},
			TSTypeReference(node) {
				if (node.typeName.type !== 'Identifier' || !isDomType(node.typeName.name)) return;
				if (declaredHere(node, node.typeName.name)) return;
				context.report({ node, messageId: 'domType', data: { name: node.typeName.name } });
			},
			BinaryExpression(node) {
				if (node.operator !== 'instanceof' || node.right.type !== 'Identifier' || !isDomType(node.right.name)) return;
				context.report({ node: node.right, messageId: 'domType', data: { name: node.right.name } });
			},
		};
	},
});
