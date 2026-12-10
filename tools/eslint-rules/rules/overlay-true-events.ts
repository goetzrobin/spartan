import { ESLintUtils, type ParserServices, type TSESTree } from '@typescript-eslint/utils';
import * as ts from 'typescript';
import { matchesAny, posixPath, propertyName, unwrap } from './overlay-utils';

// NOTE: The rule will be available in ESLint configs as "@nx/workspace-overlay-true-events"
export const RULE_NAME = 'overlay-true-events';

export const OUTSIDE_SUFFIX = 'OutsideEvent';
export const UNTYPED_MODEL = 'BrnPopoverEvent';

/** The popover's outside events, used only when a lint run has no type information. */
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

const MAX_ALIAS_DEPTH = 8;

/**
 * A model is named by the declared type of its `send`'s first parameter, `BrnXEvent`. The file that
 * declares it also exports `BrnXOutsideEvent`: the events code outside the model's home library may
 * send (`never` when none). `outside` is null when the model declares no contract.
 */
interface Model {
	name: string;
	home: string;
	outside: ReadonlySet<string> | null;
}

interface Fallback {
	home?: string[];
	outside?: string[];
}

type Options = [{ untyped?: Fallback; methods?: string[] }];
type MessageIds = 'foreignModel' | 'engineEvent' | 'opaqueEvent' | 'notAnAdapter' | 'undeclaredContract';

const LIBRARY = /^(.*\/libs\/[^/]+\/[^/]+\/)/;

function homeOf(fileName: string): string {
	const file = posixPath(fileName);
	const library = LIBRARY.exec(file);
	return library ? library[1] : file.slice(0, file.lastIndexOf('/') + 1);
}

function outsideName(name: string): string {
	return `${name.endsWith('Event') ? name.slice(0, -'Event'.length) : name}${OUTSIDE_SUFFIX}`;
}

function resolved(checker: ts.TypeChecker, symbol: ts.Symbol): ts.Symbol {
	return symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

function exportNamed(checker: ts.TypeChecker, file: ts.SourceFile, name: string): ts.Symbol | null {
	const module = checker.getSymbolAtLocation(file);
	if (!module) return null;
	const found = checker.getExportsOfModule(module).find((candidate) => candidate.getName() === name);
	return found ? resolved(checker, found) : null;
}

function eventTypes(checker: ts.TypeChecker, symbol: ts.Symbol): ReadonlySet<string> {
	const types = new Set<string>();
	const declared = checker.getDeclaredTypeOfSymbol(symbol);
	const members = declared.isUnion() ? declared.types : [declared];
	for (const member of members) {
		const property = checker.getPropertyOfType(member, 'type');
		const declaration = property?.valueDeclaration ?? property?.declarations?.[0];
		if (!property || !declaration) continue;
		const type = checker.getTypeOfSymbolAtLocation(property, declaration);
		for (const literal of type.isUnion() ? type.types : [type]) {
			if (literal.isStringLiteral()) types.add(literal.value);
		}
	}
	return types;
}

function aliasTarget(checker: ts.TypeChecker, declaration: ts.Declaration): ts.Symbol | null {
	if (!ts.isTypeAliasDeclaration(declaration) || !ts.isTypeReferenceNode(declaration.type)) return null;
	const target = checker.getSymbolAtLocation(declaration.type.typeName);
	return target ? resolved(checker, target) : null;
}

function resolveModel(services: Partial<ParserServices> | undefined, node: TSESTree.CallExpression): Model | null {
	const program = services?.program;
	const map = services?.esTreeNodeToTSNodeMap;
	if (!program || !map) return null;
	const checker = program.getTypeChecker();
	const parameter = checker.getResolvedSignature(map.get(node) as ts.CallExpression)?.getParameters()[0];
	const declaration = parameter?.valueDeclaration;
	if (!parameter || !declaration) return null;
	const type = checker.getTypeOfSymbolAtLocation(parameter, declaration);
	let symbol = type.aliasSymbol ?? type.getSymbol();
	if (!symbol || symbol.getName().startsWith('__')) return null;
	let model: Model | null = null;
	for (let depth = 0; symbol && depth < MAX_ALIAS_DEPTH; depth += 1) {
		const declared = symbol.declarations?.[0];
		if (!declared) break;
		const file = declared.getSourceFile();
		const outside = exportNamed(checker, file, outsideName(symbol.getName()));
		model = {
			name: symbol.getName(),
			home: homeOf(file.fileName),
			outside: outside ? eventTypes(checker, outside) : null,
		};
		if (outside) return model;
		symbol = aliasTarget(checker, declared) ?? undefined;
	}
	return model;
}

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
					untyped: {
						type: 'object',
						properties: {
							home: { type: 'array', items: { type: 'string' } },
							outside: { type: 'array', items: { type: 'string' } },
						},
						additionalProperties: false,
					},
					methods: { type: 'array', items: { type: 'string' } },
				},
				additionalProperties: false,
			},
		],
		messages: {
			foreignModel:
				'This sends an event to a model reached through another object ({{receiver}}). A directive only reports what happened to its own model. Fix: let the owner of `{{receiver}}` send the event, or model the relation in the engine.',
			engineEvent:
				'"{{type}}" is not in the contract of the model that takes {{model}}. The model observes it itself, so sending it from outside states something that did not happen. Fix: express the behaviour as model configuration, or report a model change if `{{model}}` cannot express it.',
			opaqueEvent:
				"The event type is not a string literal. A computed type cannot be checked against the contract. Fix: send a literal event such as `send({ type: '...' })` from the place that observed it.",
			undeclaredContract:
				'{{model}} declares no contract. Without one, nobody can tell which events code outside its library may send. Fix: export `{{outside}} = Extract<{{model}}, ...>` next to it, or `never` when nothing outside may send.',
			notAnAdapter:
				'This file sends "{{type}}" but listens to no DOM event. Events are sent by the directive that observed them. Fix: send it from the directive whose `host` listener, `addEventListener` or `listen` call observes it.',
		},
	},
	defaultOptions: [{}] as Options,
	create(context, [options]) {
		const untypedHome = options.untyped?.home ?? [];
		const untypedOutside = new Set(options.untyped?.outside ?? WRAPPER_EVENTS);
		const methods = options.methods ?? ['send'];
		const services = context.sourceCode.parserServices;
		const filename = posixPath(context.filename);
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
				const model = resolveModel(services, node);
				if (model !== null && model.outside === null) {
					report(node, 'undeclaredContract', { model: model.name, outside: outsideName(model.name) });
					return;
				}
				const home = model === null ? matchesAny(filename, untypedHome) : filename.startsWith(model.home);
				if (home) return;
				const type = eventType(node.arguments[0]);
				if (type === null) {
					if (!isPlainForwarder(node, methods)) report(node, 'opaqueEvent');
					return;
				}
				if (!(model?.outside ?? untypedOutside).has(type)) {
					report(node, 'engineEvent', { type, model: model?.name ?? UNTYPED_MODEL });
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
