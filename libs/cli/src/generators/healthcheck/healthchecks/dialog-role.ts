import type { Tree } from '@nx/devkit';
import ts from 'typescript';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/dialog-1x.json';
import { visitRewrittenFiles } from '../utils/rewrite-files';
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

const row = map.rows.find((candidate) => candidate.id === DIALOG_ROLE_ROW);
const PRIMITIVES = ['dialog', 'sheet', 'alert-dialog'];
const ROOTS = ['hlm-dialog', 'brn-dialog', 'hlm-sheet', 'brn-sheet', 'hlmDialog', 'brnDialog', 'hlmSheet', 'brnSheet'];
const ALERT_ROOTS = ['hlm-alert-dialog', 'brn-alert-dialog', 'hlmAlertDialog', 'brnAlertDialog'];
const ROLES = ['dialog', 'alertdialog'];
const SERVICES = ['BrnDialogService', 'HlmDialogService'];
const OPTION_TYPES = /\b(?:Brn|Hlm)DialogOptions\b/;
const DEFAULT_OPTIONS = 'provideBrnDialogDefaultOptions';
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import dialog-next or sheet-next: ' +
	'the 1.x dialog has the role input.';

/** Whether the attribute is the 1.x input. Any other static value is a native role, which 2.0 leaves on the element. */
function isRoleInput({ name, kind, value }: TemplateAttribute): boolean {
	if (name !== 'role') return false;
	return kind === 'input' || (kind === 'plain' && (ROLES.includes(value ?? '') || (value ?? '').includes('{{')));
}

function findInTemplates(file: string, text: string): RoleFinding[] {
	return scanTemplateTags(templateTextOf(file, text)).flatMap((tag) => {
		const names = [tag.name, ...tag.attributes.map(({ name }) => name)];
		const role = tag.attributes.find(isRoleInput);
		const isAlert = names.some((name) => ALERT_ROOTS.includes(name));
		if (role === undefined || !(isAlert || names.some((name) => ROOTS.includes(name)))) return [];
		const { start, end, nameEnd, raw } = role;
		return isAlert
			? [{ found: text.slice(start, end), start, end, replacement: null }]
			: [{ found: text.slice(start, end), start, end: nameEnd, replacement: raw.replace('role', 'dialogRole') }];
	});
}

function isInjectedService(node: ts.Expression | undefined): boolean {
	return (
		node !== undefined &&
		ts.isCallExpression(node) &&
		ts.isIdentifier(node.expression) &&
		node.expression.text === 'inject' &&
		node.arguments[0] !== undefined &&
		SERVICES.includes(node.arguments[0].getText())
	);
}

/** The variables, class fields and parameters of a file that hold a dialog service. */
function serviceNames(source: ts.SourceFile): Set<string> {
	const names = new Set<string>();
	const walk = (node: ts.Node) => {
		if (ts.isVariableDeclaration(node) || ts.isPropertyDeclaration(node) || ts.isParameter(node)) {
			if (isInjectedService(node.initializer) || SERVICES.includes(node.type?.getText() ?? '')) {
				names.add(node.name.getText());
			}
		}
		ts.forEachChild(node, walk);
	};
	walk(source);
	return names;
}

function isServiceOpen({ expression }: ts.CallExpression, services: Set<string>): boolean {
	if (!ts.isPropertyAccessExpression(expression) || expression.name.text !== 'open') return false;
	const receiver = expression.expression;
	if (ts.isIdentifier(receiver)) return services.has(receiver.text);
	if (ts.isPropertyAccessExpression(receiver) && receiver.expression.kind === ts.SyntaxKind.ThisKeyword) {
		return services.has(receiver.name.text);
	}
	return isInjectedService(receiver);
}

/** The place of the options: the last argument of the two helm ones, or the fourth argument of the brain ones. */
function isOptionsArgument(call: ts.CallExpression, argument: ts.Node, services: Set<string>): boolean {
	if (ts.isIdentifier(call.expression) && call.expression.text === DEFAULT_OPTIONS)
		return call.arguments[0] === argument;
	if (!isServiceOpen(call, services)) return false;
	return call.arguments[1] === argument || call.arguments[3] === argument;
}

function isDialogOptions(object: ts.ObjectLiteralExpression, services: Set<string>): boolean {
	const parent = object.parent;
	if (ts.isCallExpression(parent)) return isOptionsArgument(parent, object, services);
	if (ts.isVariableDeclaration(parent) || ts.isPropertyDeclaration(parent)) {
		return OPTION_TYPES.test(parent.type?.getText() ?? '');
	}
	return (ts.isSatisfiesExpression(parent) || ts.isAsExpression(parent)) && OPTION_TYPES.test(parent.type.getText());
}

/** Whether an object that is no certain dialog option may still reach one: not the value of a key, as `host` is. */
function mayBeDialogOptions(object: ts.ObjectLiteralExpression, role: ts.ObjectLiteralElementLike): boolean {
	if (ts.isPropertyAssignment(object.parent) || ts.isCallExpression(object.parent)) return false;
	return ts.isPropertyAssignment(role) && ts.isStringLiteral(role.initializer) && ROLES.includes(role.initializer.text);
}

function findInCode(file: string, text: string): RoleFinding[] {
	const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
	const services = serviceNames(source);
	const usesOptions =
		services.size > 0 || text.includes(DEFAULT_OPTIONS) || SERVICES.some((name) => text.includes(name));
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
export function findDialogRoles(file: string, text: string): RoleFinding[] {
	return [...findInTemplates(file, text), ...(file.endsWith('.ts') ? findInCode(file, text) : [])];
}

export function applyDialogRoles(file: string, text: string): string {
	return findDialogRoles(file, text)
		.sort((a, b) => b.start - a.start)
		.reduce(
			(result, { start, end, replacement }) =>
				replacement === null ? result : `${result.slice(0, start)}${replacement}${result.slice(end)}`,
			text,
		);
}

function visitDialogFiles(tree: Tree, visit: (file: string, contents: string) => void): boolean {
	const seen = new Set<string>();
	const visited = PRIMITIVES.map((primitive) =>
		visitRewrittenFiles(tree, primitive, (file, contents) => {
			if (seen.has(file)) return;
			seen.add(file);
			visit(file, contents);
		}),
	);
	return visited.includes(true);
}

export const dialogRoleHealthcheck: Healthcheck = {
	name: 'Dialog role',
	detect(tree, failure, skip) {
		const applies = visitDialogFiles(tree, (file, contents) => {
			for (const { start, found, replacement } of findDialogRoles(file, contents)) {
				const how = replacement === null ? row?.step : 'The health check can make this change.';
				failure(
					`${file}:${lineOf(contents, start)} ${found}: ${row?.note} ${how} [${DIALOG_ROLE_ROW}]`,
					HealthcheckSeverity.Error,
					replacement !== null,
				);
			}
		});
		if (!applies) skip(SKIP_REASON);
	},
	fix(tree: Tree) {
		visitDialogFiles(tree, (file, contents) => {
			const fixed = applyDialogRoles(file, contents);
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt: 'Would you like to rename the role input and option of the dialogs to dialogRole?',
};
