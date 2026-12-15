import ts from 'typescript';

/** The recipes for BrnFieldA11yService, each with its own row in `field-1x.json`. */
export const SERVICE_RECIPES = [
	'register-description',
	'register-error',
	'own-message',
	'described-by',
	'field-service',
	'custom-field',
	'message-box',
] as const;

/** The recipes for BrnLabelable, provideBrnLabelable and injectBrnLabelable. */
export const LABELABLE_RECIPES = ['brn-labelable', 'read-labelable-id'] as const;

export type FieldRecipe = (typeof SERVICE_RECIPES)[number] | (typeof LABELABLE_RECIPES)[number];

export interface FieldRecipeUse {
	/** One recipe when the code fits it completely, otherwise every candidate. */
	recipes: readonly FieldRecipe[];
	node: ts.Node;
	/** The code in the report, for example `registerDescription in HlmFieldDescription`. */
	found: string;
}

const DESCRIPTION = ['registerDescription', 'unregisterDescription'];
const ERROR = ['registerError', 'unregisterError'];
const READ = ['describedBy'];
const SERVICE_MEMBERS = [...DESCRIPTION, ...ERROR, ...READ];

/**
 * The recipes for the uses of the service. One recipe is named only when every use in the class is one
 * of a few plain forms; everything else gets all of them, so that the reader decides.
 */
export function serviceRecipeUses(
	source: ts.SourceFile,
	service: readonly ts.Identifier[],
	field: readonly ts.Identifier[],
): FieldRecipeUse[] {
	const parts = [...new Set(service.map(partOf))];
	return parts.flatMap((part) =>
		usesOfPart(
			part,
			service.filter((reference) => partOf(reference) === part),
			field.filter((reference) => partOf(reference) === part),
			/\.(spec|test)\.ts$/.test(source.fileName),
		),
	);
}

/** The recipe of one use of a labelable name: the control provides it, or a part inside the control reads it. */
export function labelableRecipeUse(reference: ts.Identifier, imported: string): FieldRecipeUse {
	const { parent } = reference;
	const use = (recipes: readonly FieldRecipe[]) => ({ recipes, node: reference, found: imported });
	if (imported === 'injectBrnLabelable' || isInjectCall(parent, reference)) return use(['read-labelable-id']);
	if (imported === 'provideBrnLabelable' || ts.isExpressionWithTypeArguments(parent)) return use(['brn-labelable']);
	if (ts.isPropertyAssignment(parent) && parent.name.getText() === 'provide') return use(['brn-labelable']);
	return use(LABELABLE_RECIPES);
}

/** The class around a reference, or else its top-level statement. */
function partOf(node: ts.Node): ts.Node {
	let part = node;
	for (let at = node; !ts.isSourceFile(at); at = at.parent) {
		if (ts.isClassLike(at)) return at;
		part = at;
	}
	return part;
}

function usesOfPart(
	part: ts.Node,
	service: ts.Identifier[],
	field: ts.Identifier[],
	isTest: boolean,
): FieldRecipeUse[] {
	const name = ts.isClassLike(part) && part.name ? ` in ${part.name.text}` : '';
	const use = (recipes: FieldRecipe | FieldRecipe[], node: ts.Identifier | undefined): FieldRecipeUse[] =>
		node ? [{ recipes: [recipes].flat(), node, found: `${node.text}${name}` }] : [];
	const unclear = [{ recipes: SERVICE_RECIPES, node: service[0], found: `${service[0].text}${name}` }];

	const isComponent = decoratorOf(part, 'Component') !== undefined;
	if (isComponent || decoratorOf(part, 'Directive') !== undefined) {
		if (extendsClass(part)) return unclear;
		if (service.some(isProvided)) {
			if (service.length > 1) return unclear;
			return use(field.some(isHosted) ? 'custom-field' : ['custom-field', 'message-box'], service[0]);
		}
		const { members, complete } = readUses(part, new Set(service), SERVICE_MEMBERS);
		if (!complete || members.length === 0) return unclear;
		const first = (names: string[]) => members.find(({ text }) => names.includes(text));
		const description = first(DESCRIPTION);
		const error = first(ERROR);
		const mayShowFieldErrors = isComponent && field.length > 0;
		const registers =
			description && error
				? use('own-message', description)
				: [
						...use('register-description', description),
						...use(mayShowFieldErrors ? ['register-error', 'own-message'] : 'own-message', error),
					];
		return [...registers, ...use('described-by', first(READ))];
	}

	if (isTest) return use('field-service', service[0]);
	const hasNoElement = ts.isFunctionDeclaration(part) || decoratorOf(part, 'Injectable') !== undefined;
	if (!hasNoElement || extendsClass(part)) return unclear;
	const { members, complete } = readUses(part, new Set(service), SERVICE_MEMBERS);
	return complete && members.length > 0 ? use('field-service', members[0]) : unclear;
}

function decoratorOf(part: ts.Node, name: string): ts.CallExpression | undefined {
	if (!ts.isClassDeclaration(part)) return undefined;
	return (ts.getDecorators(part) ?? [])
		.map(({ expression }) => expression)
		.filter(ts.isCallExpression)
		.find(({ expression }) => ts.isIdentifier(expression) && expression.text === name);
}

function extendsClass(part: ts.Node): boolean {
	return (
		ts.isClassLike(part) && (part.heritageClauses ?? []).some((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)
	);
}

/** Whether the reference is an entry of `providers` or `viewProviders`. */
function isProvided(reference: ts.Identifier): boolean {
	const property = reference.parent.parent;
	return (
		ts.isArrayLiteralExpression(reference.parent) &&
		ts.isPropertyAssignment(property) &&
		['providers', 'viewProviders'].includes(property.name.getText())
	);
}

/** Whether the reference is in `hostDirectives`, on its own or as the `directive` of an entry. */
function isHosted(reference: ts.Identifier): boolean {
	const entry = ts.isPropertyAssignment(reference.parent) ? reference.parent.parent : reference;
	const property = entry.parent.parent;
	return (
		ts.isArrayLiteralExpression(entry.parent) &&
		ts.isPropertyAssignment(property) &&
		property.name.getText() === 'hostDirectives'
	);
}

function isInjectCall(node: ts.Node, reference: ts.Node): boolean {
	return (
		ts.isCallExpression(node) &&
		ts.isIdentifier(node.expression) &&
		node.expression.text === 'inject' &&
		node.arguments[0] === reference
	);
}

function climb(node: ts.Node): ts.Node {
	let at = node;
	while (ts.isNonNullExpression(at.parent) || ts.isParenthesizedExpression(at.parent) || ts.isAsExpression(at.parent))
		at = at.parent;
	return at;
}

/**
 * The members a part reads of an injected class. `complete` is false when the part does anything else
 * with it, or lets a template or other code do so.
 */
function readUses(
	part: ts.Node,
	references: Set<ts.Node>,
	known: readonly string[],
): { members: ts.Identifier[]; complete: boolean } {
	const properties = new Set<string>();
	const locals = new Set<string>();
	const members: ts.Identifier[] = [];
	let complete = true;

	const isRead = (node: ts.Node): boolean =>
		(ts.isCallExpression(node) && [...references].some((reference) => isInjectCall(node, reference))) ||
		(ts.isPropertyAccessExpression(node) &&
			node.expression.kind === ts.SyntaxKind.ThisKeyword &&
			properties.has(node.name.text)) ||
		(ts.isIdentifier(node) && locals.has(node.text) && !isName(node));
	const hold = (node: ts.PropertyDeclaration | ts.ParameterDeclaration | ts.VariableDeclaration) => {
		if (!ts.isIdentifier(node.name) && !ts.isPrivateIdentifier(node.name)) return;
		if (!ts.isVariableDeclaration(node) && isMember(node)) {
			properties.add(node.name.text);
			if (!staysInside(node)) complete = false;
		}
		if (!ts.isPropertyDeclaration(node)) locals.add(node.name.text);
	};
	const typeHolder = (reference: ts.Node): ts.Node => {
		let at = reference.parent;
		while (ts.isTypeReferenceNode(at) || ts.isUnionTypeNode(at)) at = at.parent;
		return at;
	};

	for (const reference of references) {
		if (isInjectCall(reference.parent, reference)) continue;
		const holder = ts.isTypeReferenceNode(reference.parent) ? typeHolder(reference) : undefined;
		if (holder && ts.isParameter(holder) && (ts.isConstructorDeclaration(holder.parent) || !ts.isClassLike(part)))
			hold(holder);
		else if (!holder || !ts.isPropertyDeclaration(holder) || !holder.initializer) complete = false;
	}
	const collect = (node: ts.Node) => {
		if (
			(ts.isPropertyDeclaration(node) || ts.isVariableDeclaration(node)) &&
			node.initializer &&
			isRead(unwrap(node.initializer))
		)
			hold(node);
		ts.forEachChild(node, collect);
	};
	for (let size = -1; size !== properties.size + locals.size;) {
		size = properties.size + locals.size;
		collect(part);
	}

	const walk = (node: ts.Node) => {
		if (isRead(node)) {
			const member = memberRead(node, known);
			if (member) members.push(member);
			else if (!isPlain(node)) complete = false;
		} else if (ts.isIdentifier(node) && properties.has(node.text) && !locals.has(node.text) && !isName(node))
			complete = false;
		else if (
			(ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) &&
			node.text.split(/[^\w$]+/).some((word) => properties.has(word))
		)
			complete = false;
		ts.forEachChild(node, walk);
	};
	walk(part);
	return { members, complete };
}

function unwrap(node: ts.Expression): ts.Expression {
	return ts.isNonNullExpression(node) || ts.isParenthesizedExpression(node) || ts.isAsExpression(node)
		? unwrap(node.expression)
		: node;
}

/** Whether the identifier names something (a declaration, a member, a key) instead of reading a value. */
function isName(node: ts.Identifier): boolean {
	const { parent } = node;
	return (
		(ts.isPropertyAccessExpression(parent) && parent.name === node) ||
		((ts.isPropertyDeclaration(parent) || ts.isParameter(parent) || ts.isVariableDeclaration(parent)) &&
			parent.name === node)
	);
}

function isMember(node: ts.PropertyDeclaration | ts.ParameterDeclaration): boolean {
	return ts.isPropertyDeclaration(node) || ts.isParameterPropertyDeclaration(node, node.parent);
}

/** Only a private member is out of reach for a template, a subclass and other code. */
function staysInside(node: ts.PropertyDeclaration | ts.ParameterDeclaration): boolean {
	return (
		ts.isPrivateIdentifier(node.name) ||
		(node.modifiers ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.PrivateKeyword)
	);
}

function memberRead(node: ts.Node, known: readonly string[]): ts.Identifier | undefined {
	const read = climb(node);
	const access = read.parent;
	if (!ts.isPropertyAccessExpression(access) || access.expression !== read) return undefined;
	const { name } = access;
	if (!ts.isIdentifier(name) || !known.includes(name.text)) return undefined;
	const callee = climb(access);
	const isCalled = ts.isCallExpression(callee.parent) && callee.parent.expression === callee;
	return isCalled || READ.includes(name.text) ? name : undefined;
}

/** Whether the read only gives the value another name, or only asks whether there is one. */
function isPlain(node: ts.Node): boolean {
	const read = climb(node);
	const { parent } = read;
	if (ts.isVariableDeclaration(parent) || ts.isPropertyDeclaration(parent))
		return !ts.isObjectBindingPattern(parent.name);
	if (ts.isPrefixUnaryExpression(parent)) return true;
	if (ts.isIfStatement(parent)) return parent.expression === read;
	if (ts.isConditionalExpression(parent)) return parent.condition === read;
	return (
		ts.isBinaryExpression(parent) &&
		(parent.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken ||
			parent.operatorToken.kind === ts.SyntaxKind.ExclamationEqualsEqualsToken ||
			(parent.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && parent.left === read))
	);
}
