import { type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import ts from 'typescript';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { insideForm } from '../utils/overlay-migration';
import {
	importsRewrite,
	isRewriteReleased,
	type Rewrite,
	REWRITE_APPLIED_REASON,
	settleRewrite,
	visitRewriteFiles,
} from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';
import { stringTextsOf, templateTextsOf } from '../utils/template-text';
import { elementsOf, type TemplateAncestor } from '../utils/template-tree';

/** The attributes of the 1.x parts that set `type="button"` on their button. A test reads them from the 1.x sources. */
export const TYPED_IN_1X: readonly string[] = [
	'brnAccordionTrigger',
	'brnAlertDialogTrigger',
	'brnAlertDialogTriggerFor',
	'brnCalendarCellButton',
	'brnCalendarNextButton',
	'brnCalendarPreviousButton',
	'brnCollapsibleTrigger',
	'brnComboboxChipRemove',
	'brnComboboxTrigger',
	'brnCommandItem',
	'brnDialogTrigger',
	'brnDialogTriggerFor',
	'brnDrawerTrigger',
	'brnMessageScrollerButton',
	'brnMonthYearCalendarMonthButton',
	'brnMonthYearCalendarNextButton',
	'brnMonthYearCalendarPreviousButton',
	'brnMonthYearCalendarYearButton',
	'brnOverlayTrigger',
	'brnOverlayTriggerFor',
	'brnPopoverTrigger',
	'brnPopoverTriggerFor',
	'brnQuestionnaireNext',
	'brnQuestionnairePrevious',
	'brnQuestionnaireSkip',
	'brnSelectTrigger',
	'brnSheetTrigger',
	'brnTabsTrigger',
	'brnToggle',
	'brnToggleGroupItem',
	'hlmAlertDialogAction',
	'hlmAlertDialogCancel',
	'hlmAlertDialogTrigger',
	'hlmAlertDialogTriggerFor',
	'hlmAttachmentAction',
	'hlmAttachmentTrigger',
	'hlmCodeBlockCopyButton',
	'hlmCollapsibleTrigger',
	'hlmComboboxChipRemove',
	'hlmCommandItem',
	'hlmDialogTrigger',
	'hlmDialogTriggerFor',
	'hlmDrawerTrigger',
	'hlmDropdownMenuCheckbox',
	'hlmDropdownMenuCheckboxCdk',
	'hlmDropdownMenuCheckboxItem',
	'hlmDropdownMenuItem',
	'hlmDropdownMenuRadio',
	'hlmDropdownMenuRadioCdk',
	'hlmDropdownMenuSubTrigger',
	'hlmDropdownMenuTrigger',
	'hlmInputGroupButton',
	'hlmMenubarTrigger',
	'hlmMessageScrollerButton',
	'hlmPopoverTrigger',
	'hlmPopoverTriggerFor',
	'hlmQuestionnaireNext',
	'hlmQuestionnairePrevious',
	'hlmQuestionnaireSkip',
	'hlmSheetTrigger',
	'hlmTabsTrigger',
	'hlmToggle',
	'hlmToggleGroupItem',
	'hlmTraceCollapsibleTrigger',
	'hlm-command-item',
];

/** The same of 2.0, for the parts 1.x did not have: a button with one of them was written for 2.0. */
export const TYPED_IN_2_ONLY: readonly string[] = [
	'brnAlertDialogClose',
	'brnAutocompleteTrigger',
	'brnCalendarDay',
	'brnCalendarMonthCell',
	'brnCalendarNextMonth',
	'brnCalendarPreviousMonth',
	'brnCalendarViewTrigger',
	'brnCalendarYearCell',
	'brnCheckboxButton',
	'brnComboboxSelectAll',
	'brnDatePickerClear',
	'brnDatePickerTrigger',
	'brnMenuCheckboxItem',
	'brnMenuClear',
	'brnMenuItem',
	'brnMenuRadioItem',
	'brnMenuTrigger',
	'brnMenubarTrigger',
	'brnPaginationButton',
	'brnPaginationControl',
	'brnPaginationFirst',
	'brnPaginationLast',
	'brnPaginationNext',
	'brnPaginationPrevious',
	'brnPopoverClose',
	'brnRadioButton',
	'brnSubmenuTrigger',
	'brnSwitchButton',
	'brnTabsPaginator',
	'brnToastClose',
	'brnTooltipTrigger',
	'hlm-message-scroller-button',
	'hlmAutocompleteClear',
	'hlmAutocompleteItem',
	'hlmAutocompleteTrigger',
	'hlmComboboxClear',
	'hlmComboboxItem',
	'hlmComboboxSelectAll',
	'hlmComboboxTrigger',
	'hlmContextMenuCheckboxItem',
	'hlmContextMenuItem',
	'hlmContextMenuRadioItem',
	'hlmContextMenuSubTrigger',
	'hlmDatePickerClear',
	'hlmDatePickerTrigger',
	'hlmDropdownMenuClear',
	'hlmDropdownMenuRadioItem',
	'hlmMenubarCheckboxItem',
	'hlmMenubarItem',
	'hlmMenubarRadioItem',
	'hlmMenubarSubTrigger',
	'hlmPaginationButton',
	'hlmPopoverClose',
	'hlmSelectTrigger',
	'hlmToastAction',
	'hlmToastClose',
	'hlmTooltipTrigger',
];

/** What does the same outside of these libraries: the CDK, Material, and the menus of an early 1.x release. */
export const TYPED_ELSEWHERE: readonly string[] = [
	'cdkMenuTriggerFor',
	'cdkMenuItem',
	'cdkMenuItemCheckbox',
	'cdkMenuItemRadio',
	'cdkStepperPrevious',
	'matStepperPrevious',
	'mat-dialog-close',
	'matDialogClose',
	'brnMenuTriggerFor',
	'hlmMenuItem',
	'hlmMenuItemCheckbox',
	'hlmMenuItemRadio',
	'hlmMenuBarItem',
];

const TYPED = [...TYPED_IN_1X, ...TYPED_IN_2_ONLY, ...TYPED_ELSEWHERE].filter(
	(name) => !/^(?:brn|hlm)TooltipTrigger$/.test(name),
);
const STYLED = ['hlmBtn', 'brnButton'];
const TOOLTIPS = ['hlmTooltip', 'brnTooltip'];
/** What the fix of the tooltip writes. Nothing tells whether it did, or whether the button was written for 2.0. */
const TOOLTIPS_OF_2 = ['hlmTooltipTrigger', 'brnTooltipTrigger'];
const CLOSES = [
	'brnOverlayClose',
	...['Dialog', 'Sheet', 'Drawer'].flatMap((popup) => [`brn${popup}Close`, `hlm${popup}Close`]),
];
/** What makes a button one that set no type in 1.x and has the type button in 2.0. The first says most about it. */
const BUTTONS = [...STYLED, ...TOOLTIPS, ...TOOLTIPS_OF_2, ...CLOSES];
const TYPES = ['type', 'attr.type'];
/** The directives of Angular that show their content where it is written. */
const SHOWN_IN_PLACE = /^ng(?:If|For|SwitchCase|SwitchDefault)/;

const REWRITE: Rewrite = {
	primitives: ['button', 'tooltip', 'dialog', 'sheet', 'drawer'],
	migration: 'button-type',
};
/** What the check cannot see. It is said once, after the last button. */
export const BUTTON_TYPE_LIMIT =
	"Known limits: a button in a component used inside another template's form is not seen, and a directive that sets the type of its button is not known when it is of another library or its selector has a class or a value.";
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import the 2.0 button, tooltip, dialog, sheet or drawer: ' +
	'a 1.x button without a type submits its form by itself.';

export interface ButtonTypeFinding {
	line: number;
	column: number;
	/** The attribute that makes it a button, as `hlmBtn`. */
	button: string;
	/** Each attribute that gives it the type button in 2.0, `button` among them. */
	parts: string[];
	hasClick: boolean;
	/** Why a person has to decide, or null when the button submitted its form for sure. */
	reason: string | null;
	insertAt: number;
	text: string;
}

const applies = ({ kind }: TemplateAttribute) => kind !== 'ref' && kind !== 'output';
const has = (tag: TemplateTag, names: readonly string[]) =>
	tag.attributes.some((attribute) => applies(attribute) && names.includes(attribute.name));
const hasType = (tag: TemplateTag) =>
	tag.attributes.some((attribute) => applies(attribute) && TYPES.includes(attribute.name.toLowerCase()));

const configOf = (config: ts.ObjectLiteralExpression, name: string): ts.Expression | undefined =>
	config.properties.find(
		(property): property is ts.PropertyAssignment =>
			ts.isPropertyAssignment(property) && property.name.getText().replace(/['"]/g, '') === name,
	)?.initializer;

/** What a directive does to the type of its button: sets it to button, or to something the code does not say. */
type TypeOfButton = 'button' | 'unknown' | null;

interface UserClass {
	name: string;
	selector: string;
	own: TypeOfButton;
	/** Its host directives and the class it extends. */
	uses: string[];
}

/** An attribute selector of a user's directive that sets the type: a button needs all attributes and none of `without`. */
export interface UserType {
	directive: string;
	attributes: string[];
	without: string[];
	type: 'button' | 'unknown';
}

/** The type a value gives. A submit needs nothing: it is what the button had without a type. */
function typeOfValue(value: ts.Expression | undefined): TypeOfButton {
	if (value === undefined || !ts.isStringLiteralLike(value)) return 'unknown';
	return value.text === 'button' ? 'button' : value.text === 'submit' ? null : 'unknown';
}

/** The type a binding to a field gives as long as nothing sets the field, as `type = input<'button' | 'submit'>('button')`. */
function typeOfBinding(node: ts.ClassDeclaration, bound: ts.Expression): TypeOfButton {
	const field = ts.isStringLiteralLike(bound) ? /^\s*(\w+)(?:\(\))?\s*$/.exec(bound.text)?.[1] : undefined;
	const value = node.members
		.filter(ts.isPropertyDeclaration)
		.find((member) => field !== undefined && member.name.getText() === field)?.initializer;
	const isInput = value !== undefined && ts.isCallExpression(value) && value.expression.getText() === 'input';
	return typeOfValue(isInput ? value.arguments.at(0) : value);
}

function ownTypeOf(node: ts.ClassDeclaration, config: ts.ObjectLiteralExpression | undefined): TypeOfButton {
	const host = config && configOf(config, 'host');
	if (host !== undefined && ts.isObjectLiteralExpression(host)) {
		const written = configOf(host, 'type');
		if (written !== undefined) return typeOfValue(written);
		const bound = configOf(host, '[type]') ?? configOf(host, '[attr.type]');
		if (bound !== undefined) return typeOfBinding(node, bound);
	}
	for (const member of node.members) {
		if (!ts.isPropertyDeclaration(member) && !ts.isGetAccessor(member)) continue;
		const isType = (ts.getDecorators(member) ?? []).some(({ expression }) =>
			/^HostBinding\(\s*['"](?:attr\.)?type['"]/.test(expression.getText()),
		);
		if (isType) return typeOfValue(ts.isPropertyDeclaration(member) ? member.initializer : undefined);
	}
	return null;
}

function classesIn(source: ts.SourceFile): UserClass[] {
	const classes: UserClass[] = [];
	const visit = (node: ts.Node): void => {
		ts.forEachChild(node, visit);
		if (!ts.isClassDeclaration(node) || node.name === undefined) return;
		const call = (ts.getDecorators(node) ?? [])
			.map(({ expression }) => expression)
			.filter(ts.isCallExpression)
			.find(({ expression }) => /^(?:Directive|Component)$/.test(expression.getText()));
		const argument = call?.arguments.at(0);
		const config = argument !== undefined && ts.isObjectLiteralExpression(argument) ? argument : undefined;
		const selector = config && configOf(config, 'selector');
		classes.push({
			name: node.name.text,
			selector: selector !== undefined && ts.isStringLiteralLike(selector) ? selector.text : '',
			own: ownTypeOf(node, config),
			uses: [
				...((config && configOf(config, 'hostDirectives'))?.getText().match(/\b[A-Z]\w*/g) ?? []),
				...(node.heritageClauses ?? [])
					.filter(({ token }) => token === ts.SyntaxKind.ExtendsKeyword)
					.flatMap(({ types }) => types.map(({ expression }) => expression.getText())),
			],
		});
	};
	visit(source);
	return classes;
}

/** The buttons a selector applies to, or an empty list when it names another element, or a class. */
function buttonsOf(selector: string): { attributes: string[]; without: string[] }[] {
	return selector.split(',').flatMap((one) => {
		const without = [...one.matchAll(/:not\(\[([\w-]+)\]\)/g)].map(([, name]) => name);
		const rest = one.replace(/:not\(\[[\w-]+\]\)/g, '').trim();
		if (!/^(?:button)?(?:\[[\w-]+\])*$/.test(rest) || rest === '') return [];
		return [{ attributes: [...rest.matchAll(/\[([\w-]+)\]/g)].map(([, name]) => name), without }];
	});
}

/** The user's own directives that set the type of their button, themselves or with a directive they use or extend. */
export function typesByUser(tree: Tree): UserType[] {
	const classes: UserClass[] = [];
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (!file.endsWith('.ts')) return;
		const text = tree.read(file, 'utf-8') ?? '';
		if (!/@(?:Directive|Component)\b/.test(text) || !/\btype\b|\bhostDirectives\b|\bextends\b/.test(text)) return;
		classes.push(...classesIn(ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)));
	});
	const types = new Map<string, 'button' | 'unknown'>([
		['CdkMenuTrigger', 'button'],
		...TYPED.map((name) => [name.charAt(0).toUpperCase() + name.slice(1), 'button'] as const),
	]);
	const typeOf = ({ own, uses }: UserClass) => {
		if (own !== null) return own;
		const used = uses.map((name) => types.get(name));
		return used.includes('button') ? 'button' : used.includes('unknown') ? 'unknown' : null;
	};
	for (let known = -1; known !== types.size;) {
		known = types.size;
		for (const one of classes) {
			const type = typeOf(one);
			if (type !== null && !types.has(one.name)) types.set(one.name, type);
		}
	}
	return classes.flatMap((one) => {
		const type = typeOf(one);
		if (type === null) return [];
		return buttonsOf(one.selector).map((button) => ({ directive: one.name, ...button, type }));
	});
}

/** What shows the content of an element in another place, where it is in no form of this template, or null. */
function shownElsewhere({ name, tag }: TemplateAncestor): string | null {
	const star = tag?.attributes.find(({ kind }) => kind === 'star');
	if (star !== undefined && !SHOWN_IN_PLACE.test(star.name)) return `*${star.name}`;
	if (name !== 'ng-template' || tag?.attributes.some((attribute) => SHOWN_IN_PLACE.test(attribute.name))) return null;
	const directive = tag?.attributes.find(({ kind }) => kind === 'plain' || kind === 'input');
	return directive === undefined ? '<ng-template>' : `<ng-template ${directive.name}>`;
}

function reasonOf(tag: TemplateTag, around: readonly TemplateAncestor[]): string | null {
	const close = tag.attributes.find((attribute) => applies(attribute) && CLOSES.includes(attribute.name));
	if (close !== undefined) return `it closes its popup with ${close.name}`;
	if (has(tag, TOOLTIPS_OF_2)) return 'it is the trigger of a 2.0 tooltip';
	const elsewhere = around.map(shownElsewhere).find((name) => name !== null);
	return elsewhere === undefined ? null : `it is in ${elsewhere}, which can show it outside of the form`;
}

/** The quote of the string of a TypeScript file that an offset is in. */
function quoteAt(source: ts.SourceFile, offset: number): string {
	let quote = '`';
	const visit = (node: ts.Node): void => {
		if (offset < node.getStart() || offset >= node.end) return;
		if (ts.isStringLiteral(node)) quote = source.text[node.getStart()];
		ts.forEachChild(node, visit);
	};
	visit(source);
	return quote;
}

/** The same text and offsets, where an escaped quote or white space of a string is read as what it stands for. */
const unescaped = (text: string) => text.replace(/\\(["'`])/g, ' $1').replace(/\\[nrt]/g, '  ');

const MENTIONS = new RegExp(`(?:${BUTTONS.join('|')})\\b`);
const BUTTON_AS_WRITTEN = /<button\b(?:"[^"]*"|'[^']*'|[^<>"'])*>/gi;

/** The buttons in a form whose tag cannot be read, as `<button class="a"hlmBtn>`. */
function unreadableButtons(text: string): { start: number; parts: string[] }[] {
	const read = new Set(scanTemplateTags(text).map(({ start }) => start));
	return [...text.matchAll(BUTTON_AS_WRITTEN)].flatMap(({ 0: written, index }) => {
		if (read.has(index) || !insideForm(text, index)) return [];
		// a reference `#name` and an output `(name)` apply nothing
		const names: string[] = written.replace(/"[^"]*"|'[^']*'/g, ' ').match(/(?<![\w#(-])[\w-]+/g) ?? [];
		const parts = BUTTONS.filter((name) => names.includes(name));
		const isTyped = names.some((name) => name.toLowerCase() === 'type' || TYPED.includes(name));
		return parts.length === 0 || isTyped ? [] : [{ start: index, parts }];
	});
}

/**
 * Lists the buttons that have no type and are in a form of the same template, or name one. The browser gives them
 * the type submit, which 1.x left alone. 2.0 gives them the type button. `userTypes` gives the user's own directives
 * that set the type; it is only asked when there is a button to decide on.
 */
export function findButtonTypes(
	file: string,
	text: string,
	userTypes: () => readonly UserType[] = () => [],
): ButtonTypeFinding[] {
	const isTypeScript = file.endsWith('.ts');
	if (!MENTIONS.test(text)) return [];
	const source = isTypeScript ? ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true) : null;
	const read = (template: string) => (isTypeScript ? unescaped(template) : template);
	const templates = templateTextsOf(file, text).map(read);
	// the markup a test expects is no template
	const strings =
		isTypeScript && !/\.(?:spec|test)\.ts$/.test(file) ? stringTextsOf(file, text, MENTIONS).map(read) : [];
	const findings = new Map<number, ButtonTypeFinding>();
	const add = (start: number, parts: string[], hasClick: boolean, reason: string | null) => {
		const button = parts.at(0);
		if (button === undefined || findings.has(start)) return;
		const quote = source !== null && quoteAt(source, start) === '"' ? "'" : '"';
		findings.set(start, {
			line: lineOf(text, start),
			column: start - text.lastIndexOf('\n', start - 1),
			button,
			parts,
			hasClick,
			reason,
			insertAt: start + '<button'.length,
			text: ` type=${quote}submit${quote}`,
		});
	};
	const scan = (template: string, reasonForAll: string | null) => {
		for (const { tag, ancestors } of elementsOf(template)) {
			const parts = BUTTONS.filter((name) => has(tag, [name]));
			if (tag.name !== 'button' || parts.length === 0 || hasType(tag)) continue;
			if (has(tag, TYPED)) continue;
			const form = ancestors.findIndex(({ name }) => name === 'form');
			const namesForm = has(tag, ['form', 'attr.form']);
			if (form === -1 && !namesForm) continue;
			const byUser = userTypes().filter(
				({ attributes, without }) => attributes.every((name) => has(tag, [name])) && !has(tag, without),
			);
			if (byUser.some(({ type }) => type === 'button')) continue;
			const reason =
				byUser.length > 0
					? `its directive ${byUser[0].directive} sets the type too`
					: reasonOf(tag, namesForm ? [] : ancestors.slice(0, form));
			const hasClick = tag.attributes.some(({ kind, name }) => kind === 'output' && name === 'click');
			add(tag.start, parts, hasClick, reasonForAll ?? reason);
		}
		for (const { start, parts } of unreadableButtons(template)) {
			add(start, parts, false, 'its tag cannot be read, for example without white space between two attributes');
		}
	};
	for (const template of templates) scan(template, null);
	for (const template of strings) scan(template, 'it is in a string outside of the template of a component');
	return [...findings.values()].sort((a, b) => a.insertAt - b.insertAt);
}

const applyTypes = (text: string, findings: readonly ButtonTypeFinding[]): string =>
	findings
		.filter(({ reason }) => reason === null)
		.sort((a, b) => b.insertAt - a.insertAt)
		.reduce((result, { insertAt, text: type }) => result.slice(0, insertAt) + type + result.slice(insertAt), text);

/** The library whose 2.0 version gives a part the type button. The overlay of 1.x has none. */
function primitiveOf(part: string): string {
	const popup = /^(?:brn|hlm)(Tooltip|Dialog|Sheet|Drawer|Overlay)/.exec(part)?.[1];
	return popup === undefined ? 'button' : popup.toLowerCase();
}

/** The files to look at, with what is in them, and whether the rewrite applies to the workspace. */
function scanButtonTypes(tree: Tree, always: boolean) {
	const files: { file: string; contents: string; findings: ButtonTypeFinding[] }[] = [];
	const released = isRewriteReleased(tree);
	let types: UserType[] | null = null;
	const userTypes = () => (types ??= typesByUser(tree));
	const visit = visitRewriteFiles(
		tree,
		REWRITE,
		(file, contents) => {
			// on 1.x a button changes only with the 2.0 library of one of its own parts
			const findings = findButtonTypes(file, contents, userTypes).filter(
				({ parts }) => released || parts.some((part) => importsRewrite(tree, file, primitiveOf(part))),
			);
			if (findings.length > 0) files.push({ file, contents, findings });
		},
		always,
	);
	return { visit, files };
}

export interface ButtonTypeLeft extends ButtonTypeFinding {
	file: string;
	reason: string;
}

/**
 * Writes `type="submit"` on each button that submitted its form in 1.x without saying so, and records the rewrite as
 * applied unless a button is left to a person. Returns the files it changed and the buttons that are left. `always`
 * is for a run by hand, which is how a person says the rest is dealt with: it records the rewrite in any case.
 */
export function migrateButtonType(tree: Tree, always = false): { changed: string[]; left: ButtonTypeLeft[] } {
	const { visit, files } = scanButtonTypes(tree, always);
	const changed: string[] = [];
	const left: ButtonTypeLeft[] = [];
	for (const { file, contents, findings } of files) {
		const fixed = applyTypes(contents, findings);
		if (fixed !== contents) {
			tree.write(file, fixed);
			changed.push(file);
		}
		for (const finding of findings)
			if (finding.reason !== null) left.push({ ...finding, file, reason: finding.reason });
	}
	if (visit === 'visited') settleRewrite(tree, REWRITE, always ? 0 : left.length);
	return { changed, left };
}

export const buttonType2Healthcheck: Healthcheck = {
	name: 'Button type',
	detect(tree, failure, skip) {
		const { visit, files } = scanButtonTypes(tree, false);
		if (visit === 'unused') return skip(SKIP_REASON);
		if (visit === 'applied') return skip(REWRITE_APPLIED_REASON);

		const all = files.flatMap(({ file, findings }) => findings.map((finding) => ({ file, ...finding })));
		// only 2.0 records the rewrite
		const close = isRewriteReleased(tree)
			? ', or run `nx g @spartan-ng/cli:migrate-button-type` to close this check'
			: '';
		for (const [index, { file, line, column, button, hasClick, reason }] of all.entries()) {
			const limit = index === all.length - 1 ? `\n${BUTTON_TYPE_LIMIT}` : '';
			if (reason === null) {
				const click = hasClick ? ' with a (click)' : '';
				const orButton = hasClick ? ' (or `type="button"` when its (click) is all it should do)' : '';
				failure(
					`${file}:${line}:${column}: <button ${button}>${click} has no type in a form. It submitted the form in 1.x, and 2.0 gives it type="button". Fix: add \`type="submit"\`${orButton}, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.${limit}`,
					HealthcheckSeverity.Error,
					true,
				);
			} else {
				failure(
					`${file}:${line}:${column}: <button ${button}> has no type in a form. 2.0 gives it type="button", and the health check cannot tell whether it should submit: ${reason}. Fix: add \`type="submit"\` or \`type="button"\` by hand${close}.${limit}`,
					HealthcheckSeverity.Error,
					false,
				);
			}
		}
		settleRewrite(tree, REWRITE, all.length);
	},
	fix(tree) {
		migrateButtonType(tree);
		return true;
	},
	prompt:
		'Would you like to write type="submit" on the buttons without a type in a form, so they keep submitting it as in 1.x?',
};
