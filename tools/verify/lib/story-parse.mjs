import { runInNewContext } from 'node:vm';
import ts from 'typescript';

export const STORY_MODULE = '../src/story';
const META_KEYS = new Set(['title', 'component', 'args', 'imports', 'providers', 'routeProviders', 'render']);
const STORY_KEYS = new Set(['args', 'imports', 'providers', 'routeProviders', 'render', 'notes']);

export function parseStoryFile(fileName, sourceText, options = {}) {
	const source = ts.createSourceFile(fileName, sourceText, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
	const text = (node) => node.getText(source);

	const fileReasons = [];
	const importStatements = [];
	const importedNames = new Map();
	const helpers = [];
	const helperNames = new Set();
	const storyNodes = [];
	let metaNode;
	let metaType;

	for (const statement of source.statements) {
		if (ts.isImportDeclaration(statement)) {
			const module = statement.moduleSpecifier.text;
			if (module === STORY_MODULE) continue;
			importStatements.push(statement);
			const clause = statement.importClause;
			if (clause?.name) importedNames.set(clause.name.text, statement);
			const bindings = clause?.namedBindings;
			if (bindings && ts.isNamespaceImport(bindings)) importedNames.set(bindings.name.text, statement);
			if (bindings && ts.isNamedImports(bindings)) {
				for (const element of bindings.elements) importedNames.set(element.name.text, statement);
			}
			continue;
		}

		if (ts.isExportAssignment(statement)) {
			const call = unwrap(statement.expression);
			const isDefine =
				ts.isCallExpression(call) && ts.isIdentifier(call.expression) && call.expression.text === 'defineStories';
			const config = isDefine && call.arguments.length === 1 ? unwrap(call.arguments[0]) : undefined;
			if (config && ts.isObjectLiteralExpression(config)) {
				metaNode = config;
				metaType = call.typeArguments?.length === 1 ? text(call.typeArguments[0]) : undefined;
			} else fileReasons.push('default export is not `defineStories({ ... })`');
			continue;
		}

		if (ts.isVariableStatement(statement) && isExported(statement)) {
			for (const declaration of statement.declarationList.declarations) {
				if (!ts.isIdentifier(declaration.name)) {
					fileReasons.push('exported destructuring is not supported');
					continue;
				}
				storyNodes.push({
					exportName: declaration.name.text,
					initializer: declaration.initializer,
					description: describe(declaration),
					argsType: storyTypeArgument(declaration.type, text),
				});
			}
			continue;
		}

		helpers.push(statement);
		for (const name of declaredNames(statement)) helperNames.add(name);
	}

	if (!metaNode) {
		if (fileReasons.length === 0) fileReasons.push('no `export default defineStories({ ... })` found');
		return { fileReasons, title: undefined, stories: [], helpers: [], importStatements: [], source };
	}

	const titleNode = property(metaNode, 'title');
	const title = titleNode && ts.isStringLiteralLike(titleNode) ? titleNode.text : undefined;
	if (!title) fileReasons.push('meta.title is not a string literal');

	const metaReasons = [];
	for (const member of metaNode.properties) {
		const key = memberKey(member);
		if (!key || !META_KEYS.has(key))
			metaReasons.push(`stories key \`${key ?? text(member).slice(0, 40)}\` is not supported`);
	}
	const metaArgs = readFields(property(metaNode, 'args'), 'stories args', metaReasons, text).map((field) => ({
		...field,
		owner: 'default',
	}));
	const metaParts = readParts(metaNode, 'stories', metaReasons, text);
	const metaRender = property(metaNode, 'render');

	const helpersByName = new Map();
	for (const helper of helpers) for (const name of declaredNames(helper)) helpersByName.set(name, helper);
	pureScope = { helpers: helpersByName, imported: importedNames, resolveConstant: options.resolveConstant };

	const stories = storyNodes.map(({ exportName, initializer, description, argsType }) => {
		const reasons = [...metaReasons];
		const empty = {
			exportName,
			args: [],
			argsTypes: {},
			props: [],
			imports: [],
			providers: [],
			routeProviders: [],
			template: '',
			setup: [],
			argsName: undefined,
			namedArgs: [],
			inConstructor: false,
			description,
			notes: null,
		};
		const object = initializer && unwrap(initializer);
		if (!object || !ts.isObjectLiteralExpression(object)) {
			return { ...empty, reasons: [...reasons, 'story is not an object literal'] };
		}
		for (const member of object.properties) {
			if (!ts.isPropertyAssignment(member) && !ts.isMethodDeclaration(member)) {
				reasons.push(`story member \`${text(member).slice(0, 40)}\` is not a plain property`);
			} else if (!STORY_KEYS.has(memberKey(member))) {
				reasons.push(`story key \`${memberKey(member) ?? text(member.name)}\` is not supported`);
			}
		}

		const storyArgs = readFields(property(object, 'args'), 'args', reasons, text).map((field) => ({
			...field,
			owner: exportName,
		}));
		const args = mergeFields(metaArgs, storyArgs);
		const parts = readParts(object, 'story', reasons, text);
		const render = readRender(property(object, 'render') ?? metaRender, args, reasons, text);
		for (const name of [...render.namedArgs, ...render.readArgs]) {
			if (!args.some((field) => field.key === name)) {
				args.push({ key: name, value: 'undefined', isFunction: false, kind: null, owner: exportName });
			}
		}

		return {
			exportName,
			args,
			argsTypes: { default: metaType, [exportName]: argsType },
			props: render.props,
			imports: [...metaParts.imports, ...parts.imports],
			providers: [...metaParts.providers, ...parts.providers],
			routeProviders: [...metaParts.routeProviders, ...parts.routeProviders],
			template: render.template,
			setup: render.setup,
			argsName: render.argsName,
			namedArgs: render.namedArgs,
			inConstructor: render.inConstructor,
			description,
			notes: readNotes(property(object, 'notes'), reasons),
			reasons,
		};
	});

	pureScope = null;
	return { fileReasons, title, stories, helpers, helperNames, importStatements, importedNames, source };
}

function unwrap(expression) {
	let current = expression;
	while (
		ts.isAsExpression(current) ||
		ts.isSatisfiesExpression(current) ||
		ts.isParenthesizedExpression(current) ||
		ts.isTypeAssertionExpression(current)
	) {
		current = current.expression;
	}
	return current;
}

function isExported(statement) {
	return Boolean(statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword));
}

function declaredNames(statement) {
	if (ts.isVariableStatement(statement)) {
		return statement.declarationList.declarations.filter((d) => ts.isIdentifier(d.name)).map((d) => d.name.text);
	}
	if (
		(ts.isClassDeclaration(statement) ||
			ts.isFunctionDeclaration(statement) ||
			ts.isInterfaceDeclaration(statement) ||
			ts.isTypeAliasDeclaration(statement) ||
			ts.isEnumDeclaration(statement)) &&
		statement.name
	) {
		return [statement.name.text];
	}
	return [];
}

/** The story's doc comment, on one line, or null. */
function describe(declaration) {
	const docs = ts.getJSDocCommentsAndTags(declaration).filter((doc) => ts.isJSDoc(doc));
	const text = docs.map((doc) => ts.getTextOfJSDocComment(doc.comment) ?? '');
	const joined = text.join(' ').replace(/\s+/g, ' ').trim();
	return joined === '' ? null : joined;
}

/** `notes: { try: '...', expect: '...' }` with string literals, or null when the story has none. */
function readNotes(node, reasons) {
	if (node === undefined) return null;
	const object = unwrap(node);
	const literal = ts.isObjectLiteralExpression(object);
	const text = (name) => {
		const value = literal ? property(object, name) : undefined;
		return value !== undefined && ts.isStringLiteralLike(value) ? value.text : undefined;
	};
	const notes = { try: text('try'), expect: text('expect') };
	if (!literal || notes.try === undefined || notes.expect === undefined || object.properties.length !== 2) {
		reasons.push('notes is not `{ try, expect }` with string literals');
		return null;
	}
	return notes;
}

function memberKey(member) {
	if (!member.name) return undefined;
	return ts.isIdentifier(member.name) || ts.isStringLiteralLike(member.name) ? member.name.text : undefined;
}

function property(object, name) {
	for (const member of object.properties) {
		if (memberKey(member) !== name) continue;
		if (ts.isPropertyAssignment(member)) return member.initializer;
		if (ts.isMethodDeclaration(member)) return member;
	}
	return undefined;
}

function readFields(node, label, reasons, text) {
	if (!node) return [];
	const object = unwrap(node);
	if (!ts.isObjectLiteralExpression(object)) {
		reasons.push(`${label} is not an object literal`);
		return [];
	}
	const fields = [];
	for (const member of object.properties) {
		if (!ts.isPropertyAssignment(member)) {
			reasons.push(`${label} has a member that is not \`key: value\` (\`${text(member).slice(0, 40)}\`)`);
			continue;
		}
		if (!ts.isIdentifier(member.name) && !ts.isStringLiteralLike(member.name)) {
			reasons.push(`${label} has a computed key`);
			continue;
		}
		const key = member.name.text;
		if (!/^[A-Za-z_$][\w$]*$/.test(key)) {
			reasons.push(`${label} key \`${key}\` is not a valid class member name`);
			continue;
		}
		const value = unwrap(member.initializer);
		fields.push({
			key,
			value: text(member.initializer),
			isFunction: ts.isArrowFunction(value) || ts.isFunctionExpression(value),
			kind: literalKind(value),
		});
	}
	return fields;
}

/** `T` in `Story<T>`, as written, or undefined for a plain `Story` or no annotation. */
function storyTypeArgument(typeNode, text) {
	if (!typeNode || !ts.isTypeReferenceNode(typeNode) || typeNode.typeArguments?.length !== 1) return undefined;
	return text(typeNode.typeArguments[0]);
}

/** What kind of literal a value is: `'string'`, `'number'`, `'boolean'`, or null for anything else. */
function literalKind(value) {
	if (ts.isStringLiteralLike(value)) return 'string';
	if (ts.isNumericLiteral(value)) return 'number';
	if (ts.isPrefixUnaryExpression(value) && value.operator === ts.SyntaxKind.MinusToken) {
		return ts.isNumericLiteral(value.operand) ? 'number' : null;
	}
	if (value.kind === ts.SyntaxKind.TrueKeyword || value.kind === ts.SyntaxKind.FalseKeyword) return 'boolean';
	return null;
}

function mergeFields(base, override) {
	const merged = new Map(base.map((field) => [field.key, field]));
	for (const field of override) merged.set(field.key, field);
	return [...merged.values()];
}

function readParts(object, label, reasons, text) {
	const result = { imports: [], providers: [], routeProviders: [] };
	for (const key of Object.keys(result)) {
		const node = property(object, key);
		if (!node) continue;
		const list = unwrap(node);
		if (!ts.isArrayLiteralExpression(list) || list.elements.some(ts.isSpreadElement)) {
			reasons.push(`${label} ${key} is not a plain array`);
			continue;
		}
		result[key].push(...list.elements.map((item) => text(item)));
	}
	return result;
}

function readRender(node, args, reasons, text) {
	const result = {
		props: [],
		template: '',
		setup: [],
		argsName: undefined,
		namedArgs: [],
		readArgs: [],
		inConstructor: false,
	};
	if (!node) {
		reasons.push('story has no render function (component-only stories are not supported yet)');
		return result;
	}
	if (!ts.isArrowFunction(node) && !ts.isFunctionExpression(node)) {
		reasons.push('render is not an inline function');
		return result;
	}

	let argsName;
	if (node.parameters.length > 1) reasons.push('render takes more than one parameter');
	const parameter = node.parameters[0];
	if (parameter) {
		if (ts.isIdentifier(parameter.name)) {
			argsName = parameter.name.text;
		} else if (
			ts.isObjectBindingPattern(parameter.name) &&
			parameter.name.elements.every(
				(element) => ts.isIdentifier(element.name) && !element.propertyName && !element.initializer,
			)
		) {
			for (const element of parameter.name.elements) {
				if (element.dotDotDotToken) argsName = element.name.text;
				else result.namedArgs.push(element.name.text);
			}
		} else {
			reasons.push(`render parameter \`${text(parameter)}\` renames or defaults a destructured arg`);
		}
	}

	result.argsName = argsName;
	let returned;
	if (ts.isBlock(node.body)) {
		const statements = [...node.body.statements];
		const last = statements.pop();
		if (last && ts.isReturnStatement(last) && last.expression && !statements.some(returnsEarly)) {
			returned = unwrap(last.expression);
			result.setup = statements.map((statement) => text(statement));
			if (statements.length > 0) result.inConstructor = true;
		} else {
			reasons.push('render body does not end in a single return');
		}
	} else {
		returned = unwrap(node.body);
	}
	if (!returned || !ts.isObjectLiteralExpression(returned)) {
		if (returned) reasons.push('render does not return an object literal');
		return result;
	}

	for (const member of returned.properties) {
		const key = member.name && ts.isIdentifier(member.name) ? member.name.text : undefined;
		if (key !== 'props' && key !== 'template') {
			reasons.push(`render returns \`${key ?? text(member).slice(0, 30)}\`, only props and template are supported`);
		}
	}

	const props = property(returned, 'props');
	if (props) {
		const value = unwrap(props);
		const isArgsItself = ts.isIdentifier(value) && value.text === argsName;
		if (ts.isObjectLiteralExpression(value)) {
			for (const member of value.properties) {
				if (ts.isSpreadAssignment(member)) {
					if (!ts.isIdentifier(member.expression) || member.expression.text !== argsName) {
						reasons.push(`props spreads \`${text(member.expression)}\`, only the args can be spread`);
					}
					continue;
				}
				if (ts.isShorthandPropertyAssignment(member)) {
					if (result.namedArgs.includes(member.name.text)) continue;
					result.props.push({ key: member.name.text, value: member.name.text, isFunction: false });
					result.inConstructor = true;
					continue;
				}
				if (!ts.isPropertyAssignment(member) || !ts.isIdentifier(member.name)) {
					reasons.push(`props member \`${text(member).slice(0, 40)}\` is not \`key: value\``);
					continue;
				}
				const initializer = unwrap(member.initializer);
				const used = identifiersIn(text(member.initializer));
				if ((argsName && used.has(argsName)) || result.namedArgs.some((name) => used.has(name))) {
					result.inConstructor = true;
				}
				result.props.push({
					key: member.name.text,
					value: text(member.initializer),
					isFunction: ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer),
				});
			}
		} else if (!isArgsItself) {
			reasons.push('props is neither the args nor an object literal');
		}
	}

	if (argsName) {
		const code = [...result.setup, ...result.props.map((field) => field.value)].join('\n');
		const snippet = ts.createSourceFile('args.ts', `(() => { ${code} })`, ts.ScriptTarget.Latest, true);
		const visit = (child) => {
			if (
				ts.isPropertyAccessExpression(child) &&
				ts.isIdentifier(child.expression) &&
				child.expression.text === argsName
			) {
				if (!result.readArgs.includes(child.name.text)) result.readArgs.push(child.name.text);
			}
			ts.forEachChild(child, visit);
		};
		visit(snippet);
	}

	const template = property(returned, 'template');
	if (!template) {
		reasons.push('render returns no template');
		return result;
	}
	const literal = unwrap(template);
	if (ts.isStringLiteralLike(literal)) {
		result.template = literal.text;
	} else if (ts.isTemplateExpression(literal)) {
		let built = literal.head.text;
		for (const span of literal.templateSpans) {
			const constant = constantText(span.expression, text);
			if (constant !== undefined) {
				built += constant + span.literal.text;
				continue;
			}
			const rest = args.filter((field) => !result.namedArgs.includes(field.key));
			const bindings = readArgsToTemplate(span.expression, argsName, rest, reasons, text);
			built += bindings + span.literal.text;
		}
		result.template = built;
	} else {
		reasons.push('template is not a string');
	}
	return result;
}

function readArgsToTemplate(expression, argsName, args, reasons, text) {
	const call = unwrap(expression);
	const isCall =
		ts.isCallExpression(call) && ts.isIdentifier(call.expression) && call.expression.text === 'argsToTemplate';
	const first = isCall ? call.arguments[0] : undefined;
	if (!isCall || !first || !ts.isIdentifier(first) || first.text !== argsName || call.arguments.length > 2) {
		reasons.push(`template interpolates \`${text(expression).slice(0, 50)}\`, only argsToTemplate(args) is supported`);
		return '';
	}

	let include;
	let exclude;
	const options = call.arguments[1] && unwrap(call.arguments[1]);
	if (options) {
		if (!ts.isObjectLiteralExpression(options)) {
			reasons.push('argsToTemplate options is not an object literal');
			return '';
		}
		for (const member of options.properties) {
			const key = ts.isPropertyAssignment(member) && ts.isIdentifier(member.name) ? member.name.text : undefined;
			const list = key ? unwrap(member.initializer) : undefined;
			const literals = list && ts.isArrayLiteralExpression(list) && list.elements.every(ts.isStringLiteralLike);
			if ((key !== 'include' && key !== 'exclude') || !literals) {
				reasons.push(`argsToTemplate option \`${text(member).slice(0, 40)}\` is not supported`);
				return '';
			}
			const names = list.elements.map((element) => element.text);
			if (key === 'include') include = names;
			else exclude = names;
		}
	}

	return args
		.filter((field) => field.value !== 'undefined')
		.filter((field) => !include || include.includes(field.key))
		.filter((field) => !exclude || !exclude.includes(field.key))
		.map((field) => (field.isFunction ? `(${field.key})="${field.key}($event)"` : `[${field.key}]="${field.key}"`))
		.join(' ');
}

const PURE_GLOBALS = new Set(['Array', 'String', 'Number', 'Object', 'JSON', 'undefined']);

let pureScope = null;

function freeNames(root) {
	const declared = new Set();
	const used = new Set();
	const visit = (node) => {
		if (ts.isParameter(node) && ts.isIdentifier(node.name)) declared.add(node.name.text);
		if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name)) declared.add(node.name.text);
		if (ts.isFunctionDeclaration(node) && node.name) declared.add(node.name.text);
		if (ts.isIdentifier(node)) {
			const parent = node.parent;
			const isMember = parent && ts.isPropertyAccessExpression(parent) && parent.name === node;
			const isKey = parent && ts.isPropertyAssignment(parent) && parent.name === node;
			if (!isMember && !isKey) used.add(node.text);
		}
		ts.forEachChild(node, visit);
	};
	visit(root);
	return [...used].filter((name) => !declared.has(name));
}

function isFixedValue(initializer) {
	if (!initializer) return false;
	const value = unwrap(initializer);
	return (
		ts.isStringLiteralLike(value) ||
		ts.isTemplateExpression(value) ||
		ts.isNumericLiteral(value) ||
		value.kind === ts.SyntaxKind.TrueKeyword ||
		value.kind === ts.SyntaxKind.FalseKeyword ||
		ts.isArrowFunction(value) ||
		ts.isFunctionExpression(value)
	);
}

function pureDefinition(name, text, seen, out) {
	if (PURE_GLOBALS.has(name) || out.has(name)) return true;
	if (!pureScope || seen.has(name)) return false;
	seen.add(name);
	const helper = pureScope.helpers.get(name);
	if (helper) {
		const isConst =
			ts.isVariableStatement(helper) &&
			(helper.declarationList.flags & ts.NodeFlags.Const) !== 0 &&
			helper.declarationList.declarations.every((d) => ts.isIdentifier(d.name) && isFixedValue(d.initializer));
		if (!isConst && !ts.isFunctionDeclaration(helper)) return false;
		for (const inner of freeNames(helper)) {
			if (!pureDefinition(inner, text, seen, out)) return false;
		}
		out.set(name, text(helper).replace(/^export\s+/, ''));
		return true;
	}
	const imported = pureScope.imported.get(name);
	if (imported && pureScope.resolveConstant) {
		const value = pureScope.resolveConstant(name, imported.moduleSpecifier.text);
		if (typeof value !== 'string') return false;
		out.set(name, `const ${name} = ${JSON.stringify(value)};`);
		return true;
	}
	return false;
}

function constantText(expression, text) {
	const definitions = new Map();
	for (const name of freeNames(expression)) {
		if (!pureDefinition(name, text, new Set(), definitions)) return undefined;
	}
	try {
		const code = ts.transpile(`${[...definitions.values()].join('\n')}\nvar __value = (${text(expression)});`, {
			target: ts.ScriptTarget.ES2022,
		});
		const value = runInNewContext(`${code}\n__value`, Object.create(null), { timeout: 1000 });
		return typeof value === 'string' ? value : undefined;
	} catch {
		return undefined;
	}
}

function returnsEarly(node) {
	if (ts.isReturnStatement(node)) return true;
	if (ts.isFunctionLike(node)) return false;
	return ts.forEachChild(node, returnsEarly) ?? false;
}

export function identifiersIn(code) {
	const source = ts.createSourceFile('snippet.ts', `const __x = [\n${code}\n];`, ts.ScriptTarget.Latest, true);
	const names = new Set();
	const visit = (node) => {
		if (ts.isIdentifier(node)) names.add(node.text);
		ts.forEachChild(node, visit);
	};
	visit(source);
	names.delete('__x');
	return names;
}

export function exportedHelperText(statement, source) {
	const full = statement.getFullText(source).replace(/^\s*\n/, '');
	if (isExported(statement)) return full;
	const names = declaredNames(statement);
	if (names.length === 0) return full;

	let insertAt = statement.getStart(source);
	if (ts.isClassDeclaration(statement)) {
		const decorators = (statement.modifiers ?? []).filter(ts.isDecorator);
		const last = decorators[decorators.length - 1];
		if (last) {
			const after = source.text.slice(last.getEnd());
			insertAt = last.getEnd() + after.length - after.trimStart().length;
		}
	}
	const offset = insertAt - statement.getFullStart() - (statement.getFullText(source).length - full.length);
	return `${full.slice(0, offset)}export ${full.slice(offset)}`;
}
