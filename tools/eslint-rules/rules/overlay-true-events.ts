import { ESLintUtils, type ParserServices, type TSESTree } from '@typescript-eslint/utils';
import type * as ts from 'typescript';
import { matchesAny, propertyName, unwrap } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-true-events"
export const RULE_NAME = 'overlay-true-events';

export const POPOVER_EVENT = 'BrnPopoverEvent';

export const WRAPPER_EVENTS = [
	'trigger-press',
	'close-press',
	'popup-press',
	'focus-guard',
	'hover-enter',
	'hover-move',
	'hover-leave',
	'program-open',
	'program-close',
];

/**
 * A model's contract, keyed by the name of its event type (the declared type of `send`'s first
 * parameter). `home` matches the files of the model's own library: sends there are the model's own
 * business. `outside` lists the events code outside `home` may send; such a sender must also listen
 * to the DOM. A model without a contract gets only the general checks (own receiver, literal type).
 */
export interface Contract {
	home?: string[];
	outside?: string[];
}

export const DEFAULT_CONTRACTS: Record<string, Required<Contract>> = {
	[POPOVER_EVENT]: { home: [], outside: WRAPPER_EVENTS },
};

type Options = [{ contracts?: Record<string, Contract>; untyped?: string; methods?: string[] }];
type MessageIds = 'foreignModel' | 'engineEvent' | 'opaqueEvent' | 'notAnAdapter';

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

function keyName(key: TSESTree.Node, computed: boolean): string | null {
	if (!computed && key.type === 'Identifier') return key.name;
	return key.type === 'Literal' && typeof key.value === 'string' ? key.value : null;
}

function functionName(node: TSESTree.Node): string | null {
	const parent = node.parent;
	if (!parent) return null;
	if (parent.type === 'Property' && parent.value === node) return keyName(parent.key, parent.computed);
	if (parent.type === 'PropertyDefinition' && parent.value === node) return keyName(parent.key, parent.computed);
	if (parent.type === 'MethodDefinition') return keyName(parent.key, parent.computed);
	return null;
}

/**
 * `send: (event) => this.send(event)`: a send method whose only parameter goes on unchanged. Every
 * call of the forwarder is itself a `send` judged by this rule against the same event type, so the
 * literal is checked where it is written and the forwarder hides nothing.
 */
function isPlainForwarder(node: TSESTree.CallExpression, methods: readonly string[]): boolean {
	const argument = node.arguments[0];
	if (node.arguments.length !== 1 || argument.type !== 'Identifier') return false;
	let body: TSESTree.Node = node;
	let parent = node.parent;
	if (parent.type === 'ChainExpression') {
		body = parent;
		parent = parent.parent;
	}
	if (parent.type === 'ExpressionStatement') {
		const block = parent.parent;
		if (block.type !== 'BlockStatement' || block.body.length !== 1) return false;
		body = block;
		parent = block.parent;
	}
	if (parent.type !== 'ArrowFunctionExpression' && parent.type !== 'FunctionExpression') return false;
	if (parent.body !== body || parent.params.length !== 1) return false;
	const parameter = parent.params[0];
	if (parameter.type !== 'Identifier' || parameter.name !== argument.name) return false;
	const name = functionName(parent);
	return name !== null && methods.includes(name);
}

function typeName(type: ts.Type): string | null {
	const name = (type.aliasSymbol ?? type.getSymbol())?.getName();
	return name === undefined || name.startsWith('__') ? null : name;
}

function modelEventName(services: Partial<ParserServices> | undefined, node: TSESTree.CallExpression): string | null {
	const program = services?.program;
	const map = services?.esTreeNodeToTSNodeMap;
	if (!program || !map) return null;
	const checker = program.getTypeChecker();
	const call = map.get(node) as ts.CallExpression;
	const parameter = checker.getResolvedSignature(call)?.getParameters()[0];
	const declaration = parameter?.valueDeclaration;
	if (!parameter || !declaration) return null;
	return typeName(checker.getTypeOfSymbolAtLocation(parameter, declaration));
}

export const rule = ESLintUtils.RuleCreator(() => __filename)({
	name: RULE_NAME,
	meta: {
		type: 'problem',
		docs: {
			description:
				"Events sent to a model must describe what really happened: only to the own model, with a literal type, and, outside the model's library, only the events its contract allows, from a file that listens to the DOM",
		},
		schema: [
			{
				type: 'object',
				properties: {
					contracts: {
						type: 'object',
						additionalProperties: {
							type: 'object',
							properties: {
								home: { type: 'array', items: { type: 'string' } },
								outside: { type: 'array', items: { type: 'string' } },
							},
							additionalProperties: false,
						},
					},
					untyped: { type: 'string' },
					methods: { type: 'array', items: { type: 'string' } },
				},
				additionalProperties: false,
			},
		],
		messages: {
			foreignModel:
				'This sends an event to a model reached through another object ({{receiver}}). A directive only reports what happened to its own model; ask the owner to do it, or model the relation in the engine.',
			engineEvent:
				'"{{type}}" is not in the contract of the model that takes {{model}}: code outside its library may not send it, because the model observes it itself. Sending it from here states something that did not happen. Express the behaviour as model configuration; if the model cannot express it, report that as a model change.',
			opaqueEvent:
				'The event type is not a string literal here, so it cannot be checked. Send a literal event from the place that observed it.',
			notAnAdapter:
				'This file sends "{{type}}" but listens to no DOM event (no host listener, addEventListener or listen call). Events are sent by the directive that observed them.',
		},
	},
	defaultOptions: [{}] as Options,
	create(context, [options]) {
		const contracts: Record<string, Required<Contract>> = { ...DEFAULT_CONTRACTS };
		for (const [name, contract] of Object.entries(options.contracts ?? {})) {
			contracts[name] = {
				home: contract.home ?? contracts[name]?.home ?? [],
				outside: contract.outside ?? contracts[name]?.outside ?? [],
			};
		}
		const untyped = options.untyped ?? POPOVER_EVENT;
		const methods = options.methods ?? ['send'];
		const services = context.sourceCode.parserServices;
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
					report(node, 'foreignModel', { receiver: context.sourceCode.getText(callee.object) });
					return;
				}
				const model = modelEventName(services, node) ?? untyped;
				const contract = contracts[model];
				if (contract && matchesAny(context.filename, contract.home)) return;
				const type = eventType(node.arguments[0]);
				if (type === null) {
					if (!isPlainForwarder(node, methods)) report(node, 'opaqueEvent');
					return;
				}
				if (!contract) return;
				if (!contract.outside.includes(type)) {
					report(node, 'engineEvent', { type, model });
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
