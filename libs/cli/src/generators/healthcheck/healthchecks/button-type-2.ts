import type { Tree } from '@nx/devkit';
import ts from 'typescript';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import { type Rewrite, REWRITE_APPLIED_REASON, settleRewrite, visitRewriteFiles } from '../utils/rewrite-files';
import { lineOf, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';
import { templateTextsOf } from '../utils/template-text';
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
];

/** The same of 2.0, for the parts 1.x did not have: a button with one of them was written for 2.0. */
export const TYPED_IN_2_ONLY: readonly string[] = [
	'brnAutocompleteTrigger',
	'brnCalendarDay',
	'brnCalendarMonthCell',
	'brnCalendarNextMonth',
	'brnCalendarPreviousMonth',
	'brnCalendarViewTrigger',
	'brnCalendarYearCell',
	'brnCheckboxButton',
	'brnDatePickerClear',
	'brnDatePickerTrigger',
	'brnMenuTrigger',
	'brnRadioButton',
	'brnSwitchButton',
	'brnTabsPaginator',
	'brnToastClose',
	'hlmAutocompleteClear',
	'hlmAutocompleteTrigger',
	'hlmComboboxClear',
	'hlmComboboxTrigger',
	'hlmDatePickerClear',
	'hlmDatePickerTrigger',
	'hlmSelectTrigger',
	'hlmToastAction',
	'hlmToastClose',
];

const TYPED = new Set([...TYPED_IN_1X, ...TYPED_IN_2_ONLY]);
const BUTTONS = ['hlmBtn', 'brnButton'];
const TYPES = ['type', 'attr.type'];
/** The directives of Angular that show their content where it is written. */
const SHOWN_IN_PLACE = /^ng(?:If|For|SwitchCase|SwitchDefault)/;
const CLOSE = /^(?:brn|hlm)\w*Close$/;

const REWRITE: Rewrite = { primitives: ['button'], migration: 'button-type' };
/** What the check cannot see. It is said once, after the last button. */
export const BUTTON_TYPE_LIMIT =
	"Known limit: a button in a component used inside another template's form is not seen.";
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import button-next: ' +
	'a 1.x button without a type submits its form by itself.';

export interface ButtonTypeFinding {
	line: number;
	/** The attribute that makes it a button, as `hlmBtn`. */
	button: string;
	hasClick: boolean;
	/** Why a person has to decide, or null when the button submitted its form for sure. */
	reason: string | null;
	insertAt: number;
	text: string;
}

const applies = ({ kind }: TemplateAttribute) => kind !== 'ref' && kind !== 'output';
const has = (tag: TemplateTag, names: readonly string[]) =>
	tag.attributes.some((attribute) => applies(attribute) && names.includes(attribute.name));

/** What shows the content of an element in another place, where it is in no form of this template, or null. */
function shownElsewhere({ name, tag }: TemplateAncestor): string | null {
	const star = tag?.attributes.find(({ kind }) => kind === 'star');
	if (star !== undefined && !SHOWN_IN_PLACE.test(star.name)) return `*${star.name}`;
	if (name !== 'ng-template' || tag?.attributes.some((attribute) => SHOWN_IN_PLACE.test(attribute.name))) return null;
	const directive = tag?.attributes.find(({ kind }) => kind === 'plain' || kind === 'input');
	return directive === undefined ? '<ng-template>' : `<ng-template ${directive.name}>`;
}

function reasonOf(tag: TemplateTag, around: readonly TemplateAncestor[]): string | null {
	const close = tag.attributes.find((attribute) => applies(attribute) && CLOSE.test(attribute.name));
	if (close !== undefined) return `it closes its popup with ${close.name}`;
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

/**
 * Lists the buttons that have no type and are in a form of the same template, or name one. The browser gives them
 * the type submit, which 1.x left alone. 2.0 gives them the type button.
 */
export function findButtonTypes(file: string, text: string): ButtonTypeFinding[] {
	const findings: ButtonTypeFinding[] = [];
	for (const { tag, ancestors } of templateTextsOf(file, text).flatMap(elementsOf)) {
		const button = tag.attributes.find((attribute) => applies(attribute) && BUTTONS.includes(attribute.name));
		if (tag.name !== 'button' || button === undefined || has(tag, TYPES)) continue;
		if (tag.attributes.some((attribute) => applies(attribute) && TYPED.has(attribute.name))) continue;
		const form = ancestors.findIndex(({ name }) => name === 'form');
		const namesForm = has(tag, ['form', 'attr.form']);
		if (form === -1 && !namesForm) continue;
		const source = file.endsWith('.ts') ? ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true) : null;
		const quote = source !== null && quoteAt(source, tag.start) === '"' ? "'" : '"';
		findings.push({
			line: lineOf(text, tag.start),
			button: button.name,
			hasClick: tag.attributes.some(({ kind, name }) => kind === 'output' && name === 'click'),
			reason: reasonOf(tag, namesForm ? [] : ancestors.slice(0, form)),
			insertAt: tag.start + 1 + tag.name.length,
			text: ` type=${quote}submit${quote}`,
		});
	}
	return findings;
}

const applyTypes = (text: string, findings: readonly ButtonTypeFinding[]): string =>
	findings
		.filter(({ reason }) => reason === null)
		.sort((a, b) => b.insertAt - a.insertAt)
		.reduce((result, { insertAt, text: type }) => result.slice(0, insertAt) + type + result.slice(insertAt), text);

/** The files to look at, with what is in them, and whether the rewrite applies to the workspace. */
function scanButtonTypes(tree: Tree, always: boolean) {
	const files: { file: string; contents: string; findings: ButtonTypeFinding[] }[] = [];
	const visit = visitRewriteFiles(
		tree,
		REWRITE,
		(file, contents) => {
			const findings = findButtonTypes(file, contents);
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
 * is for a run by hand.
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
	if (visit === 'visited') settleRewrite(tree, REWRITE, left.length);
	return { changed, left };
}

export const buttonType2Healthcheck: Healthcheck = {
	name: 'Button type',
	detect(tree, failure, skip) {
		const { visit, files } = scanButtonTypes(tree, false);
		if (visit === 'unused') return skip(SKIP_REASON);
		if (visit === 'applied') return skip(REWRITE_APPLIED_REASON);

		const all = files.flatMap(({ file, findings }) => findings.map((finding) => ({ file, ...finding })));
		for (const [index, { file, line, button, hasClick, reason }] of all.entries()) {
			const limit = index === all.length - 1 ? `\n${BUTTON_TYPE_LIMIT}` : '';
			if (reason === null) {
				const click = hasClick ? ' with a (click)' : '';
				const orButton = hasClick ? ' (or `type="button"` when its (click) is all it should do)' : '';
				failure(
					`${file}:${line}: <button ${button}>${click} has no type in a form. It submitted the form in 1.x, and 2.0 gives it type="button". Fix: add \`type="submit"\`${orButton}, or accept the fix that \`nx g @spartan-ng/cli:healthcheck\` offers.${limit}`,
					HealthcheckSeverity.Error,
					true,
				);
			} else {
				failure(
					`${file}:${line}: <button ${button}> has no type in a form. 2.0 gives it type="button", and the health check cannot tell whether it should submit: ${reason}. Fix: add \`type="submit"\` or \`type="button"\` by hand.${limit}`,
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
