import ts from 'typescript';

/** What 1.x code does with BrnFieldA11yService or BrnLabelable: each has its own row in `field-1x.json`. */
export const FIELD_RECIPES = [
	'register-description',
	'register-error',
	'described-by',
	'brn-labelable',
	'own-message',
] as const;

export type FieldRecipe = (typeof FIELD_RECIPES)[number];

export interface FieldRecipeUse {
	recipe: FieldRecipe;
	/** Where the code that needs the recipe starts. */
	node: ts.Node;
	/** The code in the report, for example `registerDescription in HlmFieldDescription`. */
	found: string;
	/** Whether the members that are used name the recipe; otherwise every recipe is a candidate. */
	clear: boolean;
}

const REGISTERS_DESCRIPTION = ['registerDescription', 'unregisterDescription'];
const REGISTERS_ERROR = ['registerError', 'unregisterError'];
const READS_IDS = ['describedBy'];
const MEMBERS = [...REGISTERS_DESCRIPTION, ...REGISTERS_ERROR, ...READS_IDS];

/** The recipes the uses of the service (`service`) and of the labelable names (`labelable`) in a file need. */
export function fieldRecipeUses(
	source: ts.SourceFile,
	service: readonly ts.Identifier[],
	labelable: readonly ts.Identifier[],
): FieldRecipeUse[] {
	const parts = [...new Set(service.map(partOf))];
	const uses = parts.flatMap((part) =>
		usesOfPart(
			part,
			service.filter((reference) => partOf(reference) === part),
		),
	);
	if (labelable.length > 0)
		uses.push({
			recipe: 'brn-labelable',
			node: labelable[0],
			found: [...new Set(labelable.map(({ text }) => text))].join(', '),
			clear: true,
		});
	const start = (use: FieldRecipeUse) => use.node.getStart(source);
	return uses.sort((a, b) => start(a) - start(b));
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

function usesOfPart(part: ts.Node, references: ts.Identifier[]): FieldRecipeUse[] {
	const members = membersOf(part, new Set(references));
	const where = ts.isClassLike(part) && part.name ? ` in ${part.name.text}` : '';
	const first = (names: string[]) => members.find(({ name }) => names.includes(name.text))?.name;
	const description = first(REGISTERS_DESCRIPTION);
	const error = first(REGISTERS_ERROR);
	const ids = first(READS_IDS);
	const use = (recipe: FieldRecipe, node: ts.Identifier | undefined): FieldRecipeUse[] =>
		node ? [{ recipe, node, found: `${node.text}${where}`, clear: true }] : [];

	if (!description && !error && !ids)
		return FIELD_RECIPES.map((recipe) => ({
			recipe,
			node: references[0],
			found: `${references[0].text}${where}`,
			clear: false,
		}));
	const registers =
		description && error
			? use('own-message', description)
			: [
					...use('register-description', description),
					...use(isComponent(part) ? 'register-error' : 'own-message', error),
				];
	return [...registers, ...use('described-by', ids)];
}

function isComponent(part: ts.Node): boolean {
	return (
		ts.isClassDeclaration(part) &&
		(ts.getDecorators(part) ?? []).some(
			({ expression }) =>
				ts.isCallExpression(expression) &&
				ts.isIdentifier(expression.expression) &&
				expression.expression.text === 'Component',
		)
	);
}

/** The members of the service that the part reads, also through a property, a parameter or a local of it. */
function membersOf(part: ts.Node, references: Set<ts.Node>): { name: ts.Identifier }[] {
	const holders = new Set<string>();
	const holds = (expression: ts.Expression): boolean => {
		if (ts.isNonNullExpression(expression) || ts.isParenthesizedExpression(expression) || ts.isAsExpression(expression))
			return holds(expression.expression);
		if (ts.isCallExpression(expression)) return expression.arguments.some((argument) => references.has(argument));
		if (ts.isPropertyAccessExpression(expression))
			return expression.expression.kind === ts.SyntaxKind.ThisKeyword && holders.has(expression.name.text);
		return ts.isIdentifier(expression) && holders.has(expression.text);
	};
	const typed = (type: ts.TypeNode | undefined): boolean => {
		if (!type) return false;
		if (ts.isUnionTypeNode(type)) return type.types.some(typed);
		return ts.isTypeReferenceNode(type) && references.has(type.typeName);
	};
	const collect = (node: ts.Node) => {
		if (
			(ts.isPropertyDeclaration(node) || ts.isVariableDeclaration(node) || ts.isParameter(node)) &&
			(ts.isIdentifier(node.name) || ts.isPrivateIdentifier(node.name)) &&
			(typed(node.type) || (node.initializer && holds(node.initializer)))
		)
			holders.add(node.name.text);
		ts.forEachChild(node, collect);
	};
	for (let size = -1; size !== holders.size;) {
		size = holders.size;
		collect(part);
	}

	const members: { name: ts.Identifier }[] = [];
	const walk = (node: ts.Node) => {
		if (
			ts.isPropertyAccessExpression(node) &&
			ts.isIdentifier(node.name) &&
			MEMBERS.includes(node.name.text) &&
			holds(node.expression)
		)
			members.push({ name: node.name });
		ts.forEachChild(node, walk);
	};
	walk(part);
	return members;
}
