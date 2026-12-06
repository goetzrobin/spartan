import { ESLintUtils, type TSESTree } from '@typescript-eslint/utils';
import { matchesAny, propertyName, unwrap } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-true-events"
export const RULE_NAME = 'overlay-true-events';

export const WRAPPER_EVENTS = [
	'trigger-press',
	'close-press',
	'popup-press',
	'focus-guard',
	'hover-enter',
	'hover-move',
	'hover-leave',
	'hover-revoked',
	'program-open',
	'program-close',
];

type Options = [{ engineFiles?: string[]; wrapperEvents?: string[]; methods?: string[] }];
type MessageIds = 'foreignPopover' | 'engineEvent' | 'opaqueEvent' | 'notAnAdapter';

function isOwnReceiver(node: TSESTree.Node): boolean {
	let value = unwrap(node);
	if (value.type === 'CallExpression') value = unwrap(value.callee);
	if (value.type === 'ThisExpression' || value.type === 'Identifier') return true;
	return value.type === 'MemberExpression' && unwrap(value.object).type === 'ThisExpression';
}

function eventType(node: TSESTree.Node | undefined): string | null {
	if (!node || node.type !== 'ObjectExpression') return null;
	for (const property of node.properties) {
		if (property.type !== 'Property' || property.computed) continue;
		const key = property.key.type === 'Identifier' ? property.key.name : null;
		if (key !== 'type') continue;
		return property.value.type === 'Literal' && typeof property.value.value === 'string' ? property.value.value : null;
	}
	return null;
}

function isHostListenerKey(node: TSESTree.Property): boolean {
	const key = node.key;
	const text = key.type === 'Literal' && typeof key.value === 'string' ? key.value : null;
	return text !== null && text.startsWith('(') && text.endsWith(')');
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				'Events sent to a popover must describe what really happened: only to the own popover, only from a file that listens to the DOM, and only event types a wrapper can observe',
		},
		schema: [
			{
				type: 'object',
				properties: {
					engineFiles: { type: 'array', items: { type: 'string' } },
					wrapperEvents: { type: 'array', items: { type: 'string' } },
					methods: { type: 'array', items: { type: 'string' } },
				},
				additionalProperties: false,
			},
		],
		messages: {
			foreignPopover:
				'This sends an event to a popover reached through another object ({{receiver}}). A directive only reports what happened to its own popover; ask the owner to do it, or model the relation in the engine.',
			engineEvent:
				'"{{type}}" is an event the engine observes itself. Sending it from a wrapper states something that did not happen. Express the behaviour as model configuration; if the engine cannot express it, report that as an engine change.',
			opaqueEvent:
				'The event type is not a string literal here, so it cannot be checked. Send a literal event from the place that observed it.',
			notAnAdapter:
				'This file sends "{{type}}" but listens to no DOM event (no host listener, addEventListener or listen call). Events are sent by the directive that observed them.',
		},
	},
	defaultOptions: [{}] as Options,
	create(context, [options]) {
		const engine = matchesAny(context.filename, options.engineFiles ?? []);
		const wrapperEvents = options.wrapperEvents ?? WRAPPER_EVENTS;
		const methods = options.methods ?? ['send'];
		const sends: { node: TSESTree.CallExpression; type: string }[] = [];
		let listens = false;

		function report(node: TSESTree.Node, messageId: MessageIds, data: Record<string, string> = {}): void {
			context.report({ node, messageId, data });
		}

		return {
			Decorator(node) {
				const expression = node.expression;
				const callee = expression.type === 'CallExpression' ? expression.callee : expression;
				if (callee.type === 'Identifier' && callee.name === 'HostListener') listens = true;
			},
			Property(node) {
				if (!isHostListenerKey(node)) return;
				const holder = node.parent.parent;
				if (holder.type !== 'Property' || holder.key.type !== 'Identifier' || holder.key.name !== 'host') return;
				listens = true;
			},
			CallExpression(node) {
				const callee = unwrap(node.callee);
				if (callee.type === 'Identifier' && callee.name === 'fromEvent') listens = true;
				if (callee.type !== 'MemberExpression') return;
				const name = propertyName(callee);
				if (name === 'addEventListener' || name === 'listen') listens = true;
				if (name === null || !methods.includes(name)) return;
				if (!isOwnReceiver(callee.object)) {
					report(node, 'foreignPopover', { receiver: context.sourceCode.getText(callee.object) });
					return;
				}
				if (engine) return;
				const type = eventType(node.arguments[0]);
				if (type === null) {
					report(node, 'opaqueEvent');
					return;
				}
				if (!wrapperEvents.includes(type)) {
					report(node, 'engineEvent', { type });
					return;
				}
				sends.push({ node, type });
			},
			'Program:exit'() {
				if (listens) return;
				for (const send of sends) report(send.node, 'notAnAdapter', { type: send.type });
			},
		};
	},
});
