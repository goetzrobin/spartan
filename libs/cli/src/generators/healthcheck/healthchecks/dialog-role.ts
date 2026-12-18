import type { Tree } from '@nx/devkit';
import ts from 'typescript';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { importsRewrite, isRewriteReleased, visitRewrittenFiles } from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateAttribute } from '../utils/template-tags';
import { templateTextOf } from '../utils/template-text';

/** The map row this health check reads. */
export const DIALOG_ROLE_ROW = 'role-input';

interface RoleFinding {
	found: string;
	start: number;
	end: number;
	/** What replaces the text, or null when a person has to decide. */
	replacement: string | null;
}

/** Each primitive with the 1.x elements, attributes and services that are its own. */
const PRIMITIVES = {
	dialog: {
		roots: ['hlm-dialog', 'brn-dialog', 'hlmDialog', 'brnDialog'],
		services: ['BrnDialogService', 'HlmDialogService'],
	},
	sheet: { roots: ['hlm-sheet', 'brn-sheet', 'hlmSheet', 'brnSheet'], services: [] },
	'alert-dialog': { roots: ['hlm-alert-dialog', 'brn-alert-dialog', 'hlmAlertDialog', 'brnAlertDialog'], services: [] },
} as const satisfies Record<string, { roots: readonly string[]; services: readonly string[] }>;
export type Primitive = keyof typeof PRIMITIVES;
const ALL_PRIMITIVES: readonly Primitive[] = ['dialog', 'sheet', 'alert-dialog'];
const ROLES = ['dialog', 'alertdialog'];
const OPTION_TYPES = ['BrnDialogOptions', 'HlmDialogOptions', 'BrnDialogDefaultOptions'];
const TYPE_WRAPPERS = ['Partial', 'Readonly', 'Required'];
const OPTION_PROVIDERS = ['provideBrnDialogDefaultOptions', 'provideBrnDialogConfig'];
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import dialog-next, sheet-next or alert-dialog-next: ' +
	'the 1.x dialog has the role input.';

/** Whether the attribute is the 1.x input. Any other static value is a native role, which 2.0 leaves on the element. */
function isRoleInput({ name, kind, value }: TemplateAttribute): boolean {
	if (name !== 'role') return false;
	return kind === 'input' || (kind === 'plain' && (ROLES.includes(value ?? '') || (value ?? '').includes('{{')));
}

function findInTemplates(file: string, text: string, primitives: readonly Primitive[]): RoleFinding[] {
	const isRootOf = (primitive: Primitive, names: readonly string[]) =>
		primitives.includes(primitive) && PRIMITIVES[primitive].roots.some((root) => names.includes(root));
	return scanTemplateTags(templateTextOf(file, text)).flatMap((tag) => {
		const directives = tag.attributes.filter(({ kind }) => kind === 'plain' || kind === 'input');
		const names = [tag.name, ...directives.map(({ name }) => name)];
		const role = tag.attributes.find(isRoleInput);
		const isAlert = isRootOf('alert-dialog', names);
		if (role === undefined || !(isAlert || isRootOf('dialog', names) || isRootOf('sheet', names))) return [];
		const { start, end, nameEnd, raw } = role;
		return isAlert
			? [{ found: text.slice(start, end), start, end, replacement: null }]
			: [{ found: text.slice(start, end), start, end: nameEnd, replacement: raw.replace('role', 'dialogRole') }];
	});
}

/** The expression without the parentheses, `!`, `as` and `satisfies` around it. */
function bare(node: ts.Expression): ts.Expression {
	return ts.isParenthesizedExpression(node) ||
		ts.isNonNullExpression(node) ||
		ts.isAsExpression(node) ||
		ts.isSatisfiesExpression(node)
		? bare(node.expression)
		: node;
}

function isInjectedService(node: ts.Expression | undefined, services: readonly string[]): boolean {
	if (node === undefined) return false;
	const call = bare(node);
	return (
		ts.isCallExpression(call) &&
		ts.isIdentifier(call.expression) &&
		call.expression.text === 'inject' &&
		call.arguments[0] !== undefined &&
		services.includes(call.arguments[0].getText())
	);
}

type Declaration = ts.VariableDeclaration | ts.PropertyDeclaration | ts.ParameterDeclaration;

function holdsService({ initializer, type }: Declaration, services: readonly string[]): boolean {
	return isInjectedService(initializer, services) || services.includes(type?.getText() ?? '');
}

/** The fields of a class, with the parameters of its constructor that are fields too. */
function fieldsOf(node: ts.ClassLikeDeclaration): Declaration[] {
	return node.members.flatMap((member): Declaration[] => {
		if (ts.isPropertyDeclaration(member)) return [member];
		if (!ts.isConstructorDeclaration(member)) return [];
		return member.parameters.filter((parameter) => ts.isParameterPropertyDeclaration(parameter, member));
	});
}

/** The variables and parameters that a block, a file or a function declares itself. */
function localsOf(node: ts.Node): Declaration[] {
	if (ts.isFunctionLike(node)) return [...node.parameters];
	if (!ts.isBlock(node) && !ts.isSourceFile(node)) return [];
	return node.statements.flatMap((statement) =>
		ts.isVariableStatement(statement) ? [...statement.declarationList.declarations] : [],
	);
}

/** The declaration a name refers to: the one in the nearest scope around the node. */
function declarationOf(
	node: ts.Node,
	name: string,
	declarationsOf: (scope: ts.Node) => Declaration[],
): Declaration | undefined {
	for (let scope: ts.Node | undefined = node.parent; scope !== undefined; scope = scope.parent) {
		const found = declarationsOf(scope).find((declaration) => declaration.name.getText() === name);
		if (found !== undefined) return found;
	}
	return undefined;
}

function isServiceOpen({ expression }: ts.CallExpression, services: readonly string[]): boolean {
	if (!ts.isPropertyAccessExpression(expression) || expression.name.text !== 'open') return false;
	const receiver = bare(expression.expression);
	if (ts.isIdentifier(receiver)) {
		const declaration = declarationOf(receiver, receiver.text, localsOf);
		return declaration !== undefined && holdsService(declaration, services);
	}
	if (ts.isPropertyAccessExpression(receiver) && receiver.expression.kind === ts.SyntaxKind.ThisKeyword) {
		const owner = ts.findAncestor(receiver, ts.isClassLike);
		const field = owner && fieldsOf(owner).find(({ name }) => name.getText() === receiver.name.text);
		return field !== undefined && holdsService(field, services);
	}
	return isInjectedService(receiver, services);
}

/** The place of the options: the last argument of the two helm ones, or the fourth argument of the brain ones. */
function isOptionsArgument(call: ts.CallExpression, argument: ts.Node, services: readonly string[]): boolean {
	if (ts.isIdentifier(call.expression) && OPTION_PROVIDERS.includes(call.expression.text)) {
		return services.length > 0 && call.arguments[0] === argument;
	}
	if (!isServiceOpen(call, services)) return false;
	return call.arguments[1] === argument || call.arguments[3] === argument;
}

/** Whether a type is the options of a dialog, with or without `Partial` around it, and not a type that only names them. */
function isOptionsType(type: ts.TypeNode | undefined): boolean {
	if (type === undefined || !ts.isTypeReferenceNode(type)) return false;
	const name = type.typeName.getText();
	return OPTION_TYPES.includes(name) || (TYPE_WRAPPERS.includes(name) && isOptionsType(type.typeArguments?.[0]));
}

/** The object with the parentheses and `as const` around it, which do not change where it goes. */
function outermost(value: ts.Expression): ts.Expression {
	const parent = value.parent;
	const isPlain =
		ts.isParenthesizedExpression(parent) || (ts.isAsExpression(parent) && ts.isConstTypeReference(parent.type));
	return isPlain ? outermost(parent) : value;
}

/** The type that the code gives an object: of its variable or field, of the function that returns it, or after it. */
function declaredType(value: ts.Expression): ts.TypeNode | undefined {
	const parent = value.parent;
	if (ts.isReturnStatement(parent)) return ts.findAncestor(parent, ts.isFunctionLike)?.type;
	const hasType =
		ts.isVariableDeclaration(parent) ||
		ts.isPropertyDeclaration(parent) ||
		ts.isArrowFunction(parent) ||
		ts.isSatisfiesExpression(parent) ||
		ts.isAsExpression(parent);
	return hasType ? parent.type : undefined;
}

function isDialogOptions(object: ts.ObjectLiteralExpression, services: readonly string[]): boolean {
	const value = outermost(object);
	return ts.isCallExpression(value.parent)
		? isOptionsArgument(value.parent, value, services)
		: isOptionsType(declaredType(value));
}

/**
 * Whether an object that is no certain dialog option may still reach one. The value of a key does not, as `host`,
 * and neither does an object with a type that does not name the options.
 */
function mayBeDialogOptions(object: ts.ObjectLiteralExpression, role: ts.ObjectLiteralElementLike): boolean {
	const value = outermost(object);
	if (ts.isPropertyAssignment(value.parent) || ts.isCallExpression(value.parent)) return false;
	const type = declaredType(value)?.getText();
	if (type !== undefined && !OPTION_TYPES.some((name) => type.includes(name))) return false;
	if (!ts.isPropertyAssignment(role)) return false;
	const literal = bare(role.initializer);
	return ts.isStringLiteral(literal) && ROLES.includes(literal.text);
}

function findInCode(file: string, text: string, primitives: readonly Primitive[]): RoleFinding[] {
	const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
	const services = primitives.flatMap((primitive): readonly string[] => PRIMITIVES[primitive].services);
	const usesOptions =
		services.length > 0 && [...services, ...OPTION_PROVIDERS, ...OPTION_TYPES].some((name) => text.includes(name));
	const findings: RoleFinding[] = [];
	const walk = (node: ts.Node) => {
		ts.forEachChild(node, walk);
		if (!ts.isObjectLiteralExpression(node)) return;
		const role = node.properties.find(
			({ name }) => name !== undefined && !ts.isComputedPropertyName(name) && name.text === 'role',
		);
		if (role?.name === undefined) return;
		const start = role.getStart();
		const found = role.getText();
		if (isDialogOptions(node, services)) {
			const replacement = ts.isShorthandPropertyAssignment(role) ? 'dialogRole: role' : 'dialogRole';
			findings.push({ found, start, end: role.name.getEnd(), replacement });
		} else if (usesOptions && mayBeDialogOptions(node, role)) {
			findings.push({ found, start, end: role.getEnd(), replacement: null });
		}
	};
	walk(source);
	return findings;
}

/** Lists the 1.x `role` of the dialogs, in templates and in the options of the dialog service. */
function findDialogRoles(file: string, text: string, primitives: readonly Primitive[]): RoleFinding[] {
	return [
		...findInTemplates(file, text, primitives),
		...(file.endsWith('.ts') ? findInCode(file, text, primitives) : []),
	];
}

function applyDialogRoles(file: string, text: string, primitives: readonly Primitive[]): string {
	return findDialogRoles(file, text, primitives)
		.sort((a, b) => b.start - a.start)
		.reduce(
			(result, { start, end, replacement }) =>
				replacement === null ? result : `${result.slice(0, start)}${replacement}${result.slice(end)}`,
			text,
		);
}

/** Visits each file once, with the primitives whose 2.0 it uses: before 2.0 the others in it are still 1.x. */
export function visitDialogFiles(
	tree: Tree,
	visit: (file: string, contents: string, primitives: readonly Primitive[]) => void,
): boolean {
	const released = isRewriteReleased(tree);
	const seen = new Set<string>();
	const visited = ALL_PRIMITIVES.map((primitive) =>
		visitRewrittenFiles(tree, primitive, (file, contents) => {
			if (seen.has(file)) return;
			seen.add(file);
			visit(
				file,
				contents,
				ALL_PRIMITIVES.filter((used) => released || importsRewrite(tree, file, used)),
			);
		}),
	);
	return visited.includes(true);
}

export const dialogRoleHealthcheck: Healthcheck = {
	name: 'Dialog role',
	detect(tree, failure, skip) {
		const applies = visitDialogFiles(tree, (file, contents, primitives) => {
			for (const { start, found, replacement } of findDialogRoles(file, contents, primitives)) {
				const line = lineOf(contents, start);
				if (replacement === null) {
					failure(
						`${file}:${line} ${found}: the 2.0 dialogs have no role input or option. The role of the popup is dialogRole now, so a native role on the root element keeps its meaning. Fix: rename \`role\` to \`dialogRole\` where the object is an option of a dialog, and remove \`role\` from an alert dialog, which is always an alertdialog [${DIALOG_ROLE_ROW}].`,
						HealthcheckSeverity.Error,
						false,
					);
				} else {
					failure(
						`${file}:${line} ${found}: the 2.0 dialogs have no role input or option. The role of the popup is dialogRole now, so a native role on the root element keeps its meaning. Fix: accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers [${DIALOG_ROLE_ROW}].`,
						HealthcheckSeverity.Error,
						true,
					);
				}
			}
		});
		if (!applies) skip(SKIP_REASON);
	},
	fix(tree: Tree) {
		visitDialogFiles(tree, (file, contents, primitives) => {
			const fixed = applyDialogRoles(file, contents, primitives);
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt: 'Would you like to rename the role input and option of the dialogs to dialogRole?',
};
