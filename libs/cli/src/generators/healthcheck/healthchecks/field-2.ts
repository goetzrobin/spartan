import { type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import ts from 'typescript';
import { getComponentsPath } from '../../../utils/config';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import fieldExamples from '../migrations/examples/field-1x.json';
import fieldMap from '../migrations/field-1x.json';
import formsMap from '../migrations/forms-1x.json';
import inputMap from '../migrations/input-1x.json';
import labelMap from '../migrations/label-1x.json';
import textareaMap from '../migrations/textarea-1x.json';
import { type FieldRecipe, LABELABLE_RECIPES, labelableRecipeUse, serviceRecipeUses } from '../utils/field-recipes';
import {
	isRewriteReleased,
	type Rewrite,
	REWRITE_APPLIED_REASON,
	type RewriteVisit,
	settleRewrite,
	visitRewriteFiles,
} from '../utils/rewrite-files';
import { lineOf, scanTemplateTags } from '../utils/template-tags';
import { templateTextOf } from '../utils/template-text';

interface MigrationRow {
	id: string;
	from: string;
	to: string | null;
	by: string;
	note?: string;
	step?: string;
	/** The name of its code in `migrations/examples`. */
	example?: string;
}

/** A row of one of the five maps, written `<map>:<row id>`, for example `field-1x:entry-points`. */
export type FieldRowRef = `${'field-1x' | 'forms-1x' | 'label-1x' | 'input-1x' | 'textarea-1x'}:${string}`;

const MAPS: Record<string, MigrationRow[]> = {
	'field-1x': fieldMap.rows,
	'forms-1x': formsMap.rows,
	'label-1x': labelMap.rows,
	'input-1x': inputMap.rows,
	'textarea-1x': textareaMap.rows,
};

export function fieldRow(ref: FieldRowRef): MigrationRow | undefined {
	const [name, id] = ref.split(':');
	return MAPS[name]?.find((row) => row.id === id);
}

/** The `script` rows of the five maps; the spec checks that each has a detection here. */
export const FIELD_SCRIPT_ROWS: readonly FieldRowRef[] = [
	'field-1x:entry-points',
	'field-1x:error-timing',
	'field-1x:show-on-dirty',
	'field-1x:brn-field-control-described-by',
	'forms-1x:entry-point',
	'forms-1x:show-on-dirty',
	'forms-1x:value-accessor-types',
	'label-1x:entry-points',
	'label-1x:selector',
	'input-1x:entry-points',
	'textarea-1x:entry-points',
];

export interface FieldFinding {
	rows: FieldRowRef[];
	line: number;
	/** What the health check found, as written in the file. */
	found: string;
	/** What the health check writes, or what to do by hand when it cannot. */
	text: string;
	fixable: boolean;
	/**
	 * Reported, but it does not keep the rewrite from being recorded: the code keeps working on 2.0
	 * (a custom ErrorStateMatcher), or there is nothing the health check could find to change.
	 */
	advisory: boolean;
	/** Whether it is about a use of BrnFieldA11yService or BrnLabelable. */
	isRecipeUse?: boolean;
	/** The recipes it describes. The first finding of a run that describes one also prints its code. */
	recipes?: readonly FieldRecipe[];
	/** That code, printed below the finding. */
	example?: string;
}

/** A file with the imports and re-exports that hold it on 1.x. */
export interface HeldFile {
	file: string;
	holds: FieldHold[];
}

export interface FieldFileResult {
	findings: FieldFinding[];
	/** The file with every change the health check can make. */
	fixed: string;
	/** The imports that keep the connected 1.x parts of the file, and the brnLabel of its template, on 1.x. */
	holds: FieldHold[];
}

/** An import or a re-export that has to stay, and with it every connected 1.x part of its file. */
export interface FieldHold {
	kind: 'import' | 're-export';
	module: string;
	line: number;
}

interface Edit {
	start: number;
	end: number;
	text: string;
}

const BRAIN = '@spartan-ng/brain';
const FIELD_NEXT = `${BRAIN}/field-next`;
const FORM_CONTROL_NEXT = `${BRAIN}/form-control-next`;
export const FIELD_ON_CHANGE = `provideBrnFieldConfig({ validationMode: 'onChange' })`;
export const FIELD_ON_BLUR = `provideBrnFieldConfig({ validationMode: 'onBlur' })`;
const PROVIDE_CONFIG = 'provideBrnFieldConfig';
const SHOW_ON_DIRTY_ROWS: FieldRowRef[] = ['field-1x:show-on-dirty', 'forms-1x:show-on-dirty'];
const DESCRIBED_BY_ROW: FieldRowRef = 'field-1x:brn-field-control-described-by';
const CUSTOM_MATCHER_ROW: FieldRowRef = 'field-1x:custom-matcher-to-show-errors';
const ERROR_TIMING_ROW: FieldRowRef = 'field-1x:error-timing';
const LABEL_SELECTOR_ROW: FieldRowRef = 'label-1x:selector';
/** The control attributes that need a native element in 2.0, and the elements they work on. */
const NATIVE_CONTROLS: readonly { attributes: string[]; elements: string[]; row: FieldRowRef }[] = [
	{ attributes: ['brnInput'], elements: ['input', 'textarea'], row: 'input-1x:native-element' },
	{ attributes: ['hlmInput'], elements: ['input', 'textarea', 'select'], row: 'input-1x:native-element' },
	{ attributes: ['brnTextarea', 'hlmTextarea'], elements: ['textarea'], row: 'textarea-1x:native-element' },
];
const ONE_FILE_LIMIT =
	'The health check compares the parts in one file only: move the 1.x parts in other files that work with these at the same time.';

type NameRule =
	/** The name is exported by `target`, as `as` when it was renamed. */
	| { kind: 'move'; target: string; as?: string; row?: FieldRowRef }
	/** The name goes away (BrnFieldControlDescribedBy). */
	| { kind: 'drop'; row: FieldRowRef }
	/** The name has no counterpart the health check can write: an agent row, or a name 2.0 keeps. */
	| { kind: 'keep'; row: FieldRowRef; advisory?: boolean }
	/** provideErrorStateMatcher and ShowOnDirtyErrorStateMatcher: gone once their call is rewritten. */
	| { kind: 'show-on-dirty' };

interface EntryPoint {
	/** The entry-point row of the map. */
	row: FieldRowRef;
	/** The entry point the names move to, named in the reports. */
	target: string;
	names: Record<string, NameRule>;
	/**
	 * Whether the import may keep some of its names while the others move. Only the forms import:
	 * its names go to different places. The other entry points hold the connected parts, which do not
	 * see each other across 1.x and 2.x: in one file they all move or they all stay.
	 */
	splits: boolean;
	/** The row for a host directive entry that lists inputs or outputs of the control. */
	hostMappingRow?: FieldRowRef;
}

const moveAll = (names: string[], target: string): Record<string, NameRule> =>
	Object.fromEntries(names.map((name) => [name, { kind: 'move', target }]));

const HELM_FIELD_NAMES = [
	'FieldVariants',
	'HlmField',
	'HlmFieldContent',
	'HlmFieldDescription',
	'HlmFieldError',
	'HlmFieldGroup',
	'HlmFieldImports',
	'HlmFieldLabel',
	'HlmFieldLegend',
	'HlmFieldSeparator',
	'HlmFieldSet',
	'HlmFieldTitle',
];

/** The 1.x entry points and what becomes of each name they export. */
function entryPoints(importAlias: string): Map<string, EntryPoint> {
	const keep = (row: FieldRowRef, advisory = false): NameRule => ({ kind: 'keep', row, advisory });
	const helm = (name: string) => `${importAlias}/${name}`;
	return new Map<string, EntryPoint>([
		[
			`${BRAIN}/field`,
			{
				row: 'field-1x:entry-points',
				target: FIELD_NEXT,
				splits: false,
				names: {
					...moveAll(['BrnField', 'BrnFieldImports'], FIELD_NEXT),
					BrnFieldControlDescribedBy: { kind: 'drop', row: DESCRIBED_BY_ROW },
					BrnFieldControl: keep('field-1x:brn-field-control'),
					BrnFieldA11yService: keep('field-1x:brn-field-a11y-service'),
					BrnLabelable: keep('field-1x:brn-labelable'),
					provideBrnLabelable: keep('field-1x:brn-labelable'),
					injectBrnLabelable: keep('field-1x:brn-labelable'),
				},
			},
		],
		[
			helm('field'),
			{
				row: 'field-1x:entry-points',
				target: helm('field-next'),
				splits: false,
				names: moveAll(HELM_FIELD_NAMES, helm('field-next')),
			},
		],
		[
			`${BRAIN}/forms`,
			{
				row: 'forms-1x:entry-point',
				target: FIELD_NEXT,
				splits: true,
				names: {
					ChangeFn: {
						kind: 'move',
						target: FORM_CONTROL_NEXT,
						as: 'BrnFormControlChangeFn',
						row: 'forms-1x:value-accessor-types',
					},
					TouchFn: {
						kind: 'move',
						target: FORM_CONTROL_NEXT,
						as: 'BrnFormControlTouchFn',
						row: 'forms-1x:value-accessor-types',
					},
					provideErrorStateMatcher: { kind: 'show-on-dirty' },
					ShowOnDirtyErrorStateMatcher: { kind: 'show-on-dirty' },
					ErrorStateMatcher: keep(CUSTOM_MATCHER_ROW, true),
					createStateTracker: keep('forms-1x:state-trackers'),
					ReactiveStateTracker: keep('forms-1x:state-trackers'),
					SignalStateTracker: keep('forms-1x:state-trackers'),
					StateTracker: keep('forms-1x:state-trackers'),
					controlStateEqual: keep('forms-1x:state-trackers'),
					ControlState: keep('forms-1x:control-state'),
				},
			},
		],
		[
			`${BRAIN}/label`,
			{
				row: 'label-1x:entry-points',
				target: FIELD_NEXT,
				splits: false,
				names: {
					BrnLabel: { kind: 'move', target: FIELD_NEXT, as: 'BrnFieldLabel' },
					BrnLabelImports: { kind: 'move', target: FIELD_NEXT, as: 'BrnFieldLabel' },
				},
			},
		],
		[
			helm('label'),
			{
				row: 'label-1x:entry-points',
				target: helm('label-next'),
				splits: false,
				names: moveAll(['HlmLabel', 'HlmLabelImports'], helm('label-next')),
			},
		],
		[
			`${BRAIN}/input`,
			{
				row: 'input-1x:entry-points',
				target: `${BRAIN}/input-next`,
				splits: false,
				hostMappingRow: 'input-1x:host-directive-inputs',
				names: moveAll(['BrnInput', 'BrnInputImports'], `${BRAIN}/input-next`),
			},
		],
		[
			helm('input'),
			{
				row: 'input-1x:entry-points',
				target: helm('input-next'),
				splits: false,
				names: moveAll(['HlmInput', 'HlmInputImports'], helm('input-next')),
			},
		],
		[
			`${BRAIN}/textarea`,
			{
				row: 'textarea-1x:entry-points',
				target: `${BRAIN}/textarea-next`,
				splits: false,
				hostMappingRow: 'textarea-1x:host-directive-inputs',
				names: moveAll(['BrnTextarea', 'BrnTextareaImports'], `${BRAIN}/textarea-next`),
			},
		],
		[
			helm('textarea'),
			{
				row: 'textarea-1x:entry-points',
				target: helm('textarea-next'),
				splits: false,
				names: moveAll(['HlmTextarea', 'HlmTextareaImports'], helm('textarea-next')),
			},
		],
	]);
}

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** An import of the 1.x field or forms: what makes the application keep the 1.x error timing. */
function oneXFieldImport(importAlias: string): RegExp {
	return new RegExp(`from\\s+['"](?:${escapeRegExp(BRAIN)}/(?:field|forms)|${escapeRegExp(importAlias)}/field)['"]`);
}

function applyEdits(text: string, edits: Edit[]): string {
	return [...edits]
		.sort((a, b) => b.start - a.start)
		.reduce((result, edit) => result.slice(0, edit.start) + edit.text + result.slice(edit.end), text);
}

/** The identifiers in the file that refer to a binding by name, outside the import declarations. */
function referencesByName(source: ts.SourceFile): Map<string, ts.Identifier[]> {
	const references = new Map<string, ts.Identifier[]>();
	const isReference = (node: ts.Identifier) => {
		const parent = node.parent;
		if (ts.isPropertyAccessExpression(parent) && parent.name === node) return false;
		if (
			(ts.isPropertyAssignment(parent) ||
				ts.isPropertyDeclaration(parent) ||
				ts.isMethodDeclaration(parent) ||
				ts.isPropertySignature(parent)) &&
			parent.name === node
		)
			return false;
		return true;
	};
	const walk = (node: ts.Node) => {
		if (ts.isImportDeclaration(node)) return;
		if (ts.isIdentifier(node) && isReference(node))
			references.set(node.text, [...(references.get(node.text) ?? []), node]);
		ts.forEachChild(node, walk);
	};
	walk(source);
	return references;
}

/** The edit that removes an element of an array literal, with its comma. */
function removeElement(array: ts.ArrayLiteralExpression, element: ts.Expression): Edit {
	const elements = array.elements;
	const index = elements.indexOf(element);
	if (index < elements.length - 1) return { start: element.getStart(), end: elements[index + 1].getStart(), text: '' };
	if (index > 0) return { start: elements[index - 1].end, end: element.end, text: '' };
	return { start: element.getStart(), end: elements.hasTrailingComma ? elements.end : element.end, text: '' };
}

/** Where BrnFieldControlDescribedBy can be removed: an element of hostDirectives or imports. */
function describedByRemoval(reference: ts.Identifier): Edit | null {
	const listed = (array: ts.Node, names: string[]) =>
		ts.isArrayLiteralExpression(array) &&
		ts.isPropertyAssignment(array.parent) &&
		ts.isIdentifier(array.parent.name) &&
		names.includes(array.parent.name.text);
	const parent = reference.parent;
	if (ts.isArrayLiteralExpression(parent) && listed(parent, ['hostDirectives', 'imports']))
		return removeElement(parent, reference);
	// hostDirectives: [{ directive: BrnFieldControlDescribedBy, inputs: [...] }]
	if (
		ts.isPropertyAssignment(parent) &&
		ts.isIdentifier(parent.name) &&
		parent.name.text === 'directive' &&
		ts.isObjectLiteralExpression(parent.parent) &&
		listed(parent.parent.parent, ['hostDirectives'])
	)
		return removeElement(parent.parent.parent as ts.ArrayLiteralExpression, parent.parent);
	return null;
}

/** The call `forwardRef(() => X)` around a reference to X, or the reference itself. */
function throughForwardRef(reference: ts.Identifier): ts.Expression {
	const arrow = reference.parent;
	if (!ts.isArrowFunction(arrow) || arrow.body !== reference) return reference;
	const call = arrow.parent;
	return ts.isCallExpression(call) && ts.isIdentifier(call.expression) && call.expression.text === 'forwardRef'
		? call
		: reference;
}

/** The host directive entry `{ directive: X, inputs: [...] }` of a reference to X, if it maps anything. */
function hostMapping(reference: ts.Identifier): ts.ObjectLiteralExpression | null {
	const property = throughForwardRef(reference).parent;
	const nameOf = (node: ts.ObjectLiteralElementLike) =>
		node.name && (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name)) ? node.name.text : null;
	if (!ts.isPropertyAssignment(property) || nameOf(property) !== 'directive') return null;
	const entry = property.parent;
	const maps = entry.properties.some((member) => {
		if (!['inputs', 'outputs'].includes(nameOf(member) ?? '')) return false;
		return !(
			ts.isPropertyAssignment(member) &&
			ts.isArrayLiteralExpression(member.initializer) &&
			member.initializer.elements.length === 0
		);
	});
	return maps ? entry : null;
}

interface Specifier {
	imported: string;
	local: string;
	typeOnly: boolean;
	node: ts.ImportSpecifier;
}

interface MovedName {
	target: string;
	/** The specifier as written in the new import, for example `type BrnFormControlTouchFn`. */
	text: string;
}

/**
 * Finds the 1.x field, forms, label, input and textarea code in one file and rewrites what it can:
 * the imports of the 1.x entry points, provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher), the
 * BrnFieldControlDescribedBy host directive and the brnLabel attribute. The connected parts (field,
 * label, input and textarea) move together or stay together. A `.html` file only has its attributes;
 * `component` is the component it belongs to, with the imports that hold it. `heldFiles` are the files
 * of the workspace that stay on 1.x: their parts read a matcher this file may provide.
 */
export function analyzeFieldFile(
	file: string,
	text: string,
	importAlias = '@spartan-ng/helm',
	component?: HeldFile,
	heldFiles: HeldFile[] = [],
): FieldFileResult {
	const findings: FieldFinding[] = [];
	const edits: Edit[] = [];
	const result = (holds: FieldHold[], keeper: string): FieldFileResult => {
		templateLabels(text, holds.length > 0 ? `${keeper} keeps ${holdNames(holds)}` : null, findings, edits);
		templateControls(file, text, findings);
		return {
			findings: findings.sort((a, b) => a.line - b.line),
			fixed: applyEdits(text, edits),
			holds,
		};
	};
	if (!file.endsWith('.ts')) return result(component?.holds ?? [], component?.file ?? '');

	const table = entryPoints(importAlias);
	const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
	const declarations = source.statements.filter(ts.isImportDeclaration);
	const oneX = declarations.flatMap((declaration) => {
		const specifier = declaration.moduleSpecifier;
		const entry = ts.isStringLiteral(specifier) ? table.get(specifier.text) : undefined;
		return entry ? [{ declaration, entry, module: (specifier as ts.StringLiteral).text }] : [];
	});
	const reExports = source.statements.filter(ts.isExportDeclaration).flatMap((declaration) => {
		const specifier = declaration.moduleSpecifier;
		const entry = specifier && ts.isStringLiteral(specifier) ? table.get(specifier.text) : undefined;
		return entry && !entry.splits ? [{ declaration, entry, module: (specifier as ts.StringLiteral).text }] : [];
	});
	if (oneX.length === 0 && reExports.length === 0) return result([], 'this file');

	const references = referencesByName(source);
	const refs = (name: string) => references.get(name) ?? [];
	const line = (node: ts.Node) => lineOf(text, node.getStart());
	const add = (finding: Omit<FieldFinding, 'advisory'> & { advisory?: boolean }) =>
		findings.push({ advisory: false, ...finding });
	const step = (row: FieldRowRef) => fieldRow(row)?.step ?? fieldRow(row)?.note ?? '';
	const added: MovedName[] = [];

	const specifiers = (declaration: ts.ImportDeclaration): Specifier[] | null => {
		const bindings = declaration.importClause?.namedBindings;
		if (!bindings || !ts.isNamedImports(bindings) || declaration.importClause?.name) return null;
		return bindings.elements.map((node) => ({
			imported: (node.propertyName ?? node.name).text,
			local: node.name.text,
			typeOnly: Boolean(declaration.importClause?.isTypeOnly || node.isTypeOnly),
			node,
		}));
	};
	const formsSpecifiers = oneX
		.filter(({ module }) => module === `${BRAIN}/forms`)
		.flatMap(({ declaration }) => specifiers(declaration) ?? []);
	const localOf = (name: string) => formsSpecifiers.find((specifier) => specifier.imported === name)?.local;
	const provideLocal = localOf('provideErrorStateMatcher');
	const dirtyLocal = localOf('ShowOnDirtyErrorStateMatcher');
	const rewrittenCalls = new Set<ts.Node>();
	const dirtyCalls: ts.CallExpression[] = [];
	if (provideLocal && dirtyLocal) {
		for (const reference of refs(provideLocal)) {
			const call = reference.parent;
			if (!ts.isCallExpression(call) || call.expression !== reference || call.arguments.length !== 1) continue;
			const [argument] = call.arguments;
			if (!ts.isIdentifier(argument) || argument.text !== dirtyLocal) continue;
			rewrittenCalls.add(reference).add(argument);
			dirtyCalls.push(call);
		}
	}
	const leftOver = (local: string) => refs(local).filter((reference) => !rewrittenCalls.has(reference));

	/** What becomes of each name of an import, before anything is written. */
	const read = ({ declaration, entry, module }: OneXImport, matcherReader: string | null) => {
		const names = specifiers(declaration);
		const mappingRow = entry.hostMappingRow;
		const mappings = mappingRow
			? (names ?? []).flatMap(({ local, imported }) =>
					refs(local).flatMap((reference) =>
						hostMapping(reference) ? [{ reference, imported, row: mappingRow }] : [],
					),
				)
			: [];
		const kept: { specifier: Specifier; row: FieldRowRef; advisory: boolean; text: string }[] = [];
		const going: MovedName[] = [];
		const renames: Edit[] = [];
		const removals: Edit[] = [];
		const extra: FieldFinding[] = [];
		const drops: Specifier[] = [];
		for (const specifier of names ?? []) {
			const rule: NameRule = entry.names[specifier.imported] ?? { kind: 'keep', row: entry.row };
			const keepIt = (row: FieldRowRef, text: string, advisory = false) =>
				kept.push({ specifier, row, advisory, text });
			switch (rule.kind) {
				case 'keep':
					keepIt(
						rule.row,
						rule.row === entry.row
							? `${specifier.imported} is not exported by ${entry.target}: rewrite it by hand.`
							: step(rule.row),
						rule.advisory,
					);
					break;
				case 'show-on-dirty': {
					const rest = leftOver(specifier.local);
					if (rest.length === 0 && matcherReader !== null)
						keepIt('forms-1x:show-on-dirty', `Left with its call while ${matcherReader}.`);
					else if (rest.length === 0) drops.push(specifier);
					else if (specifier.imported === 'provideErrorStateMatcher')
						keepIt(
							CUSTOM_MATCHER_ROW,
							`A custom matcher keeps working (deprecated), but no longer marks a valid control invalid. ${step(CUSTOM_MATCHER_ROW)}`,
							true,
						);
					else
						keepIt(
							'forms-1x:show-on-dirty',
							`ShowOnDirtyErrorStateMatcher is used other than in provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher): write ${FIELD_ON_CHANGE} there by hand.`,
						);
					break;
				}
				case 'drop': {
					const all = refs(specifier.local).map(describedByRemoval);
					if (all.some((edit) => edit === null)) {
						keepIt(
							rule.row,
							`${specifier.imported} is used other than in hostDirectives or imports: remove it by hand. ${fieldRow(rule.row)?.note}`,
						);
						break;
					}
					drops.push(specifier);
					removals.push(...(all as Edit[]));
					extra.push({
						rows: [rule.row],
						line: line(specifier.node),
						found: specifier.imported,
						text: `${fieldRow(rule.row)?.note} The health check removes it from hostDirectives and imports.`,
						fixable: true,
						advisory: false,
					});
					break;
				}
				case 'move': {
					const as = rule.as ?? specifier.imported;
					const spread = refs(specifier.local).some((reference) => ts.isSpreadElement(reference.parent));
					if (as !== specifier.imported && spread && specifier.imported.endsWith('Imports')) {
						keepIt(entry.row, `...${specifier.local} is spread: write ${as} in its place by hand.`);
						break;
					}
					const aliased = specifier.node.propertyName !== undefined;
					const local = aliased ? specifier.local : as;
					if (!aliased && as !== specifier.imported)
						renames.push(
							...refs(specifier.local).map((reference) => ({
								start: reference.getStart(),
								end: reference.end,
								text: as,
							})),
						);
					going.push({
						target: rule.target,
						text: `${specifier.typeOnly ? 'type ' : ''}${as}${local !== as ? ` as ${local}` : ''}`,
					});
					if (rule.row)
						extra.push({
							rows: [rule.row],
							line: line(specifier.node),
							found: specifier.imported,
							text: `Becomes ${as} from ${rule.target}.`,
							fixable: true,
							advisory: false,
						});
					break;
				}
			}
		}
		return { declaration, entry, module, names, mappings, kept, going, renames, removals, extra, drops };
	};
	type Reading = ReturnType<typeof read>;

	const connected = oneX.filter(({ entry }) => !entry.splits).map((found) => read(found, null));
	const staying = connected.filter(
		({ names, mappings, kept }) => names === null || mappings.length > 0 || kept.length > 0,
	);
	const holds: FieldHold[] = [
		...staying.map(({ declaration, module }) => ({ kind: 'import' as const, module, line: line(declaration) })),
		...reExports.map(({ declaration, module }) => ({
			kind: 're-export' as const,
			module,
			line: line(declaration),
		})),
	];
	for (const { declaration, entry, module } of reExports)
		add({
			rows: [entry.row],
			line: line(declaration),
			found: `re-export from '${module}'`,
			text: `Left as it is: the health check does not rewrite a re-export. Re-export the names from ${entry.target} by hand, and move the files that import them from here at the same time.`,
			fixable: false,
		});
	const matcherReader = holds.length > 0 ? `this file keeps ${holdNames(holds)}` : heldFilesText(heldFiles);

	// provideErrorStateMatcher(ShowOnDirtyErrorStateMatcher) becomes the field's onChange validation mode,
	// which the 1.x parts of a held file do not read. The 2.x parts read the matcher too, so the call can stay.
	for (const call of dirtyCalls) {
		add({
			rows: SHOW_ON_DIRTY_ROWS,
			line: line(call),
			found: call.getText(),
			text:
				matcherReader !== null
					? `Left while ${matcherReader}: the 1.x parts there read the matcher.`
					: `Becomes ${FIELD_ON_CHANGE} from ${FIELD_NEXT}.`,
			fixable: matcherReader === null,
		});
		if (matcherReader !== null) continue;
		edits.push({ start: call.getStart(), end: call.end, text: FIELD_ON_CHANGE });
		added.push({ target: FIELD_NEXT, text: PROVIDE_CONFIG });
	}

	const refsTo = (name: string) =>
		connected
			.filter(({ module }) => module === `${BRAIN}/field`)
			.flatMap(({ names }) => names ?? [])
			.filter(({ imported }) => imported === name)
			.flatMap(({ local }) => refs(local));
	const recipeUses = [
		...serviceRecipeUses(source, refsTo('BrnFieldA11yService'), refsTo('BrnField')),
		...['BrnLabelable', 'provideBrnLabelable', 'injectBrnLabelable'].flatMap((name) =>
			refsTo(name).map((reference) => labelableRecipeUse(reference, name)),
		),
	].sort((one, other) => one.node.getStart() - other.node.getStart());
	for (const [index, { recipes, node, found }] of recipeUses.entries()) {
		const earlier = recipeUses.slice(0, index).find((use) => use.recipes.join() === recipes.join());
		add({
			rows: recipes.map((recipe): FieldRowRef => `field-1x:${recipe}`),
			line: line(node),
			found,
			text: earlier ? `The same as for line ${line(earlier.node)}.` : recipeText(recipes),
			fixable: false,
			isRecipeUse: true,
			...(earlier ? {} : { recipes }),
		});
	}
	/** The report of a name that is gone points at the recipes of its uses. */
	const goneText = (name: string, otherwise: string) => {
		const isLabelable = ['BrnLabelable', 'provideBrnLabelable', 'injectBrnLabelable'].includes(name);
		if (!isLabelable && name !== 'BrnFieldA11yService') return otherwise;
		const lines = recipeUses
			.filter(({ recipes }) => LABELABLE_RECIPES.some((recipe) => recipes.includes(recipe)) === isLabelable)
			.map(({ node }) => line(node));
		return lines.length === 0
			? 'It is gone in 2.0 and this file does not use it: remove the import.'
			: `It is gone in 2.0. Follow the recipe reported for line ${[...new Set(lines)].join(', ')}, then remove the import.`;
	};

	const reportKept = ({ kept }: Reading) => {
		for (const { specifier, row, advisory, text: why } of kept)
			add({
				rows: [row],
				line: line(specifier.node),
				found: specifier.imported,
				text: goneText(specifier.imported, why),
				fixable: false,
				advisory,
			});
	};
	const keptNames = ({ kept }: Reading) => kept.map(({ specifier }) => specifier.imported).join(', ');

	const notNamed = ({ target }: EntryPoint) => `Not a named import: import what this file uses from ${target} by hand.`;

	const leave = (reading: Reading) => {
		const { declaration, entry, module, names, mappings, kept, drops } = reading;
		const others = holds.filter((hold) => hold.line !== line(declaration) || hold.module !== module);
		const reasons = [
			...(names === null ? [notNamed(entry)] : []),
			...(kept.length > 0
				? [
						`Left as it is while it imports ${keptNames(reading)}, which ${entry.target} has no counterpart for: rewrite those first.`,
					]
				: []),
			...(mappings.length > 0
				? ['Left as it is. A host directive entry lists inputs or outputs of it: change that entry first.']
				: []),
		];
		add({
			rows: [entry.row],
			line: line(declaration),
			found: `import from '${module}'`,
			text: [
				...reasons,
				...(others.length > 0
					? [
							`${reasons.length === 0 ? 'Left as it is. ' : ''}The 1.x field, label, input and textarea parts of a file move together, and this file keeps ${holdNames(others)}: change that first.`,
						]
					: []),
				...(reasons.length > 0 ? [ONE_FILE_LIMIT] : []),
			].join(' '),
			fixable: false,
		});
		for (const { reference, imported, row } of mappings)
			add({
				rows: [row],
				line: line(reference),
				found: `hostDirectives entry of ${imported}`,
				text: step(row),
				fixable: false,
			});
		reportKept(reading);
		for (const specifier of drops)
			add({
				rows: [DESCRIBED_BY_ROW],
				line: line(specifier.node),
				found: specifier.imported,
				text: `Left while this file keeps ${holdNames(holds)}. ${fieldRow(DESCRIBED_BY_ROW)?.note}`,
				fixable: false,
			});
	};

	const plans: ImportPlan[] = [];
	const move = (reading: Reading) => {
		const { declaration, entry, module, kept, going, renames, removals, extra } = reading;
		const targets = [...new Set(going.map((name) => name.target))];
		add({
			rows: [entry.row],
			line: line(declaration),
			found: `import from '${module}'`,
			text:
				kept.length > 0
					? `Keeps ${keptNames(reading)}${going.length > 0 ? '; the health check moves the rest' : ''}.`
					: targets.length > 0
						? `Becomes an import from ${targets.join(' and ')}.`
						: 'Goes away: nothing it imported is left.',
			fixable: kept.length === 0,
			advisory: kept.length > 0 && kept.every((name) => name.advisory),
		});
		reportKept(reading);
		findings.push(...extra);
		edits.push(...renames, ...removals);
		plans.push({ declaration, kept: kept.map(({ specifier }) => specifier), names: going });
	};

	connected.forEach(holds.length > 0 ? leave : move);
	for (const found of oneX.filter(({ entry }) => entry.splits)) {
		const reading = read(found, matcherReader);
		if (reading.names !== null) {
			move(reading);
			continue;
		}
		add({
			rows: [found.entry.row],
			line: line(found.declaration),
			found: `import from '${found.module}'`,
			text: notNamed(found.entry),
			fixable: false,
		});
	}

	plans.sort((a, b) => a.declaration.getStart() - b.declaration.getStart());
	writeImports(text, declarations, plans, added, edits);
	return result(holds, 'this file');
}

/** The step of one recipe, or when the code fits none for certain, the steps of all with the code each is for. */
function recipeText(recipes: readonly FieldRecipe[]): string {
	const rowOf = (recipe: FieldRecipe) => fieldRow(`field-1x:${recipe}`);
	if (recipes.length === 1) return rowOf(recipes[0])?.step ?? '';
	return [
		'The health check cannot tell which recipe fits. Choose by what the code does, also in its template and in other files. More than one can apply:',
		...recipes.map((recipe) => `- ${recipe}, if ${rowOf(recipe)?.from}: ${rowOf(recipe)?.step}`),
		'',
	].join('\n');
}

const EXAMPLES_FILE = 'node_modules/@spartan-ng/cli/src/generators/healthcheck/migrations/examples/field-1x.json';
const EXAMPLES_PAGE = 'https://www.spartan.ng/documentation/migrating-to-2';

/** Prints the code of each recipe once, at the first finding that describes it. Later findings say where it is. */
function withExamples(findings: LocatedFieldFinding[]): LocatedFieldFinding[] {
	const printed = new Map<FieldRecipe, string>();
	return findings.map(({ file, finding }) => {
		const recipes = (finding.recipes ?? []).filter((recipe) => fieldRow(`field-1x:${recipe}`)?.example);
		const shown = recipes.filter((recipe) => !printed.has(recipe));
		const elsewhere = recipes
			.filter((recipe) => printed.has(recipe))
			.map(
				(recipe) =>
					`The code of ${recipe} is in the report of ${printed.get(recipe)}, under "${fieldRow(`field-1x:${recipe}`)?.example}" in ${EXAMPLES_FILE}, and on ${EXAMPLES_PAGE}#field-${recipe}.`,
			);
		for (const recipe of shown) printed.set(recipe, `${file}:${finding.line}`);
		if (recipes.length === 0) return { file, finding };
		return {
			file,
			finding: {
				...finding,
				text: [finding.text, ...elsewhere].join(' '),
				...(shown.length > 0 ? { example: shown.map(recipeExample).join('\n') } : {}),
			},
		};
	});
}

/** The 2.0 import and the code of a recipe, as a report shows them. */
function recipeExample(recipe: FieldRecipe): string | undefined {
	const name = fieldRow(`field-1x:${recipe}`)?.example;
	const example = Object.entries(fieldExamples).find(([key]) => key === name)?.[1];
	if (!example) return undefined;
	const imports = example.after.split('\n').filter((line) => line.includes(`'${FIELD_NEXT}'`));
	return [
		`Example of ${recipe}. Import in 2.0: ${imports.join(' ')}`,
		'',
		'1.x:',
		'',
		example.before.trimEnd(),
		'',
		'The same part in 2.0:',
		'',
		example.after.trimEnd(),
		'',
	].join('\n');
}

interface OneXImport {
	declaration: ts.ImportDeclaration;
	entry: EntryPoint;
	module: string;
}

/** Names what holds a file in a report, for example `the import from '@spartan-ng/brain/field' on line 3`. */
const holdNames = (holds: FieldHold[]) =>
	holds.map(({ kind, module, line }) => `the ${kind} from '${module}' on line ${line}`).join(' and ');

/** Names the files that hold a matcher, or null when there is none. */
const heldFilesText = (files: HeldFile[]) =>
	files.length === 0 ? null : files.map(({ file, holds }) => `${file} keeps ${holdNames(holds)}`).join(', ');

interface ImportPlan {
	declaration: ts.ImportDeclaration;
	/** The specifiers that stay in the 1.x import (forms only). */
	kept: Specifier[];
	/** The names that move, as written in their new import. */
	names: MovedName[];
}

/**
 * Writes the imports of the rewritten names. An import that moves whole, unchanged, to an entry
 * point nothing else in the file imports from only has its path changed. Otherwise the names join
 * the file's import of their entry point, or a new import in the place of the first 1.x import that
 * goes away.
 */
function writeImports(
	text: string,
	declarations: ts.ImportDeclaration[],
	plans: ImportPlan[],
	added: MovedName[],
	edits: Edit[],
): void {
	if (plans.length === 0 && added.length === 0) return;
	const planned = new Set(plans.map((plan) => plan.declaration));
	const existing = (target: string) =>
		declarations.find(
			(declaration) =>
				!planned.has(declaration) &&
				ts.isStringLiteral(declaration.moduleSpecifier) &&
				declaration.moduleSpecifier.text === target &&
				!declaration.importClause?.isTypeOnly &&
				declaration.importClause?.namedBindings !== undefined &&
				ts.isNamedImports(declaration.importClause.namedBindings),
		);
	const users = new Map<string, number>();
	for (const { target } of [...plans.flatMap((plan) => plan.names), ...added])
		users.set(target, (users.get(target) ?? 0) + 1);
	const pathOnly = (plan: ImportPlan) => {
		const target = plan.names[0]?.target;
		return (
			target !== undefined &&
			plan.kept.length === 0 &&
			users.get(target) === plan.names.length &&
			!existing(target) &&
			plan.names.length === specifierCount(plan.declaration) &&
			plan.names.every((name, index) => name.target === target && name.text === specifierText(plan.declaration, index))
		);
	};
	const quote = text[plans[0]?.declaration.moduleSpecifier.getStart() ?? -1] === '"' ? '"' : "'";

	const pool = new Map<string, string[]>();
	for (const { target, text: name } of [
		...plans.filter((plan) => !pathOnly(plan)).flatMap((plan) => plan.names),
		...added,
	])
		pool.set(target, [...new Set([...(pool.get(target) ?? []), name])]);

	const removed: ts.ImportDeclaration[] = [];
	for (const plan of plans) {
		const specifier = plan.declaration.moduleSpecifier;
		if (plan.kept.length > 0) {
			const bindings = plan.declaration.importClause?.namedBindings as ts.NamedImports;
			edits.push({
				start: bindings.getStart(),
				end: bindings.end,
				text: `{ ${plan.kept.map(({ node }) => node.getText()).join(', ')} }`,
			});
		} else if (pathOnly(plan)) {
			edits.push({ start: specifier.getStart() + 1, end: specifier.end - 1, text: plan.names[0].target });
		} else removed.push(plan.declaration);
	}

	const created: string[] = [];
	for (const [target, names] of pool) {
		const bindings = existing(target)?.importClause?.namedBindings as ts.NamedImports | undefined;
		if (!bindings) {
			created.push(`import { ${names.join(', ')} } from ${quote}${target}${quote};`);
			continue;
		}
		const have = new Set(bindings.elements.map((element) => element.name.text));
		const missing = names.filter((name) => !have.has(name.replace(/^type /, '').replace(/^.* as /, '')));
		const last = bindings.elements.at(-1);
		if (missing.length === 0) continue;
		edits.push(
			last
				? { start: last.end, end: last.end, text: `, ${missing.join(', ')}` }
				: { start: bindings.getStart(), end: bindings.end, text: `{ ${missing.join(', ')} }` },
		);
	}

	removed.forEach((declaration, index) => {
		if (index === 0 && created.length > 0) {
			edits.push({ start: declaration.getStart(), end: declaration.end, text: created.join('\n') });
			return;
		}
		const end = text[declaration.end] === '\n' ? declaration.end + 1 : declaration.end;
		edits.push({ start: declaration.getStart(), end, text: '' });
	});
	if (removed.length === 0 && created.length > 0) {
		const last = declarations.at(-1);
		const at = last ? last.end : 0;
		edits.push({ start: at, end: at, text: last ? `\n${created.join('\n')}` : `${created.join('\n')}\n` });
	}
}

function specifierCount(declaration: ts.ImportDeclaration): number {
	const bindings = declaration.importClause?.namedBindings;
	return bindings && ts.isNamedImports(bindings) ? bindings.elements.length : 0;
}

function specifierText(declaration: ts.ImportDeclaration, index: number): string {
	const element = (declaration.importClause?.namedBindings as ts.NamedImports).elements[index];
	const name = element.propertyName ? `${element.propertyName.text} as ${element.name.text}` : element.name.text;
	return `${element.isTypeOnly || declaration.importClause?.isTypeOnly ? 'type ' : ''}${name}`;
}

/** brnLabel becomes brnFieldLabel, unless an import holds the component: `held` says which. */
function templateLabels(text: string, held: string | null, findings: FieldFinding[], edits: Edit[]): void {
	if (!text.includes('brnLabel')) return;
	for (const tag of scanTemplateTags(text)) {
		for (const attribute of tag.attributes) {
			if (attribute.raw !== 'brnLabel') continue;
			findings.push({
				rows: [LABEL_SELECTOR_ROW],
				line: lineOf(text, attribute.start),
				found: `<${tag.name} brnLabel`,
				text: held === null ? 'Becomes brnFieldLabel.' : `Left while ${held}.`,
				fixable: held === null,
				advisory: false,
			});
			if (held === null) edits.push({ start: attribute.start, end: attribute.nameEnd, text: 'brnFieldLabel' });
		}
	}
}

/** Reports the input and textarea attributes on an element they do not work on: 2.0 needs the native element. */
function templateControls(file: string, text: string, findings: FieldFinding[]): void {
	const controls = NATIVE_CONTROLS.filter(({ attributes }) => attributes.some((name) => text.includes(name)));
	if (controls.length === 0) return;
	for (const tag of scanTemplateTags(templateTextOf(file, text))) {
		for (const { attributes, elements, row } of controls) {
			if (elements.includes(tag.name)) continue;
			for (const attribute of tag.attributes.filter(({ raw }) => attributes.includes(raw)))
				findings.push({
					rows: [row],
					line: lineOf(text, attribute.start),
					found: `<${tag.name} ${attribute.raw}`,
					text: fieldRow(row)?.step ?? '',
					fixable: false,
					advisory: false,
				});
		}
	}
}

/**
 * Adds provideBrnFieldConfig({ validationMode: 'onBlur' }) to the providers of an application config
 * (an `ApplicationConfig` object, or the providers given to bootstrapApplication), so the fields keep
 * the 1.x error timing. Leaves a config that provides a field config, or ShowOnDirtyErrorStateMatcher
 * (it becomes the onChange config), and reports providers it cannot add to.
 */
export function analyzeApplicationConfig(
	file: string,
	text: string,
): { configs: number; findings: FieldFinding[]; fixed: string } {
	const findings: FieldFinding[] = [];
	const edits: Edit[] = [];
	const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
	const configs: ts.ObjectLiteralExpression[] = [];
	const walk = (node: ts.Node) => {
		if (
			ts.isVariableDeclaration(node) &&
			node.type &&
			ts.isTypeReferenceNode(node.type) &&
			node.type.typeName.getText() === 'ApplicationConfig' &&
			node.initializer &&
			ts.isObjectLiteralExpression(node.initializer)
		)
			configs.push(node.initializer);
		if (
			ts.isCallExpression(node) &&
			ts.isIdentifier(node.expression) &&
			node.expression.text === 'bootstrapApplication' &&
			node.arguments[1] &&
			ts.isObjectLiteralExpression(node.arguments[1])
		)
			configs.push(node.arguments[1]);
		ts.forEachChild(node, walk);
	};
	walk(source);

	for (const config of configs) {
		const providers = config.properties.find(
			(property): property is ts.PropertyAssignment =>
				ts.isPropertyAssignment(property) && ts.isIdentifier(property.name) && property.name.text === 'providers',
		);
		const array = providers?.initializer;
		const at = lineOf(text, (providers ?? config).getStart());
		if (!array || !ts.isArrayLiteralExpression(array)) {
			findings.push({
				rows: [ERROR_TIMING_ROW],
				line: at,
				found: providers ? `providers: ${providers.initializer.getText()}` : 'an application config without providers',
				text: `Add ${FIELD_ON_BLUR} from ${FIELD_NEXT} to its providers by hand to keep the 1.x error timing.`,
				fixable: false,
				advisory: false,
			});
			continue;
		}
		if (/\bprovideBrnFieldConfig\s*\(|\bShowOnDirtyErrorStateMatcher\b/.test(array.getText())) continue;
		findings.push({
			rows: [ERROR_TIMING_ROW],
			line: at,
			found: 'providers',
			text: `${fieldRow(ERROR_TIMING_ROW)?.note} The health check can make this change.`,
			fixable: true,
			advisory: false,
		});
		edits.push(appendElement(text, array, FIELD_ON_BLUR));
	}

	if (edits.length > 0) edits.push(importEdit(text, source, FIELD_NEXT, PROVIDE_CONFIG));
	return { configs: configs.length, findings, fixed: applyEdits(text, edits) };
}

function appendElement(text: string, array: ts.ArrayLiteralExpression, element: string): Edit {
	const last = array.elements.at(-1);
	if (!last) return { start: array.getStart() + 1, end: array.end - 1, text: element };
	if (!array.getText().includes('\n')) return { start: last.end, end: last.end, text: `, ${element}` };
	const lineStart = text.lastIndexOf('\n', last.getStart()) + 1;
	const indent = /^[ \t]*/.exec(text.slice(lineStart))?.[0] ?? '';
	return { start: last.end, end: last.end, text: `,\n${indent}${element}` };
}

/** Imports `name` from `target`: into the file's import of it, or as a new import after the last one. */
function importEdit(text: string, source: ts.SourceFile, target: string, name: string): Edit {
	const declarations = source.statements.filter(ts.isImportDeclaration);
	const into = declarations.find(
		(declaration) =>
			ts.isStringLiteral(declaration.moduleSpecifier) &&
			declaration.moduleSpecifier.text === target &&
			!declaration.importClause?.isTypeOnly &&
			declaration.importClause?.namedBindings !== undefined &&
			ts.isNamedImports(declaration.importClause.namedBindings),
	);
	const bindings = into?.importClause?.namedBindings as ts.NamedImports | undefined;
	if (bindings) {
		if (bindings.elements.some((element) => element.name.text === name)) return { start: 0, end: 0, text: '' };
		const last = bindings.elements.at(-1);
		return last
			? { start: last.end, end: last.end, text: `, ${name}` }
			: { start: bindings.getStart(), end: bindings.end, text: `{ ${name} }` };
	}
	const quote = declarations[0]?.moduleSpecifier.getText().startsWith('"') ? '"' : "'";
	const statement = `import { ${name} } from ${quote}${target}${quote};`;
	const last = declarations.at(-1);
	return last
		? { start: last.end, end: last.end, text: `\n${statement}` }
		: { start: 0, end: 0, text: `${statement}\n` };
}

export function describeFieldFinding(file: string, finding: FieldFinding): string {
	const fix =
		finding.fixable && !finding.text.includes('The health check') ? ' The health check can make this change.' : '';
	const where = file ? `${file}:${finding.line} ${finding.found}: ` : '';
	return `${where}${finding.text}${fix} ${finding.rows.map((row) => `[${row}]`).join('')}${finding.example ? `\n\n${finding.example}` : ''}`;
}

const REWRITE: Rewrite = {
	primitives: ['field', 'forms', 'label', 'input', 'textarea', 'form-control'],
	migration: 'field-forms',
};
const SKIP_REASON =
	'Runs once @spartan-ng/brain is 2.0 or later, or on files that import field-next, input-next, label-next, ' +
	'textarea-next or form-control-next: until then the 1.x field, forms, label, input and textarea stay as they are.';
const NO_CONFIG = `No application config was found (an ApplicationConfig, or the providers of bootstrapApplication): add ${FIELD_ON_BLUR} from ${FIELD_NEXT} to the providers of each application that uses the 1.x field, to keep its error timing.`;

const HELM_COPY =
	'If this is a copy of generated helm code, replace it with the 2.x version. If it is your own file or you changed it, use this recipe. Do it in this run: once the rewrite of the field is recorded, this warning does not come back.';

export interface LocatedFieldFinding {
	/** Empty for a finding about the workspace rather than a file. */
	file: string;
	finding: FieldFinding;
}

export interface FieldMigration {
	visit: RewriteVisit;
	findings: LocatedFieldFinding[];
	/** The files the run changed; empty unless it was asked to write. */
	changed: string[];
}

/**
 * Finds, and with `write` rewrites, the 1.x field, forms, label, input and textarea code: in every file
 * once the workspace is on 2.0 (unless components.json records the rewrite), before that in the files
 * that import a -next entry point. Leaves the helm libraries in the components path: they are
 * generated code of their own version. It only says where one uses BrnFieldA11yService or BrnLabelable. Once on 2.0, a workspace that imports the 1.x field or forms
 * gets the 1.x error timing in its application config. `always` is for a run by hand.
 */
export function runFieldMigration(tree: Tree, importAlias: string, write: boolean, always = false): FieldMigration {
	const components = `${getComponentsPath(tree)
		.replace(/^\.?\/+/, '')
		.replace(/\/+$/, '')}/`;
	const isHelm = (file: string) => file.replace(/^\/+/, '').startsWith(components);
	const oneX = oneXFieldImport(importAlias);
	const findings: LocatedFieldFinding[] = [];
	const changed: string[] = [];
	const save = (file: string, before: string, after: string) => {
		if (!write || after === before) return;
		tree.write(file, after);
		changed.push(file);
	};
	let usesOneX = false;

	const files: { file: string; contents: string }[] = [];
	const copies: { file: string; contents: string }[] = [];
	const visit = visitRewriteFiles(
		tree,
		REWRITE,
		(file, contents) => {
			(isHelm(file) ? copies : files).push({ file, contents });
		},
		always,
	);
	const heldIn = (file: string, contents: string): HeldFile => ({
		file,
		holds: analyzeFieldFile(file, contents, importAlias).holds,
	});
	const heldFiles = files
		.filter(({ file }) => file.endsWith('.ts'))
		.map(({ file, contents }) => heldIn(file, contents))
		.filter(({ holds }) => holds.length > 0);
	for (const { file, contents } of files) {
		if (file.endsWith('.ts') && oneX.test(contents)) usesOneX = true;
		const component = file.endsWith('.html') ? file.replace(/\.html$/, '.ts') : null;
		const owner =
			component !== null && tree.exists(component) ? heldIn(component, tree.read(component, 'utf-8') ?? '') : undefined;
		const result = analyzeFieldFile(file, contents, importAlias, owner, heldFiles);
		findings.push(...result.findings.map((finding) => ({ file, finding })));
		save(file, contents, result.fixed);
	}

	for (const { file, contents } of copies.filter(({ file }) => file.endsWith('.ts')))
		findings.push(
			...analyzeFieldFile(file, contents, importAlias)
				.findings.filter(({ isRecipeUse }) => isRecipeUse)
				.map((finding) => ({ file, finding: { ...finding, text: `${HELM_COPY} ${finding.text}`, advisory: true } })),
		);

	if (visit === 'visited' && usesOneX && isRewriteReleased(tree)) {
		let configs = 0;
		visitNotIgnoredFiles(tree, '/', (file) => {
			if (!file.endsWith('.ts') || file.endsWith('.spec.ts') || file.endsWith('.server.ts') || isHelm(file)) return;
			const contents = tree.read(file, 'utf-8');
			if (!contents || !/\bApplicationConfig\b|\bbootstrapApplication\b/.test(contents)) return;
			const result = analyzeApplicationConfig(file, contents);
			configs += result.configs;
			findings.push(...result.findings.map((finding) => ({ file, finding })));
			save(file, contents, result.fixed);
		});
		if (configs === 0)
			findings.push({
				file: '',
				finding: { rows: [ERROR_TIMING_ROW], line: 0, found: '', text: NO_CONFIG, fixable: false, advisory: true },
			});
	}
	return { visit, findings: withExamples(findings), changed };
}

/** Rewrites what it can and returns the reports of what it cannot. Records the rewrite once nothing is left. */
export function migrateFieldForms(
	tree: Tree,
	importAlias = '@spartan-ng/helm',
	always = false,
): { changed: string[]; reports: string[] } {
	const { visit, findings, changed } = runFieldMigration(tree, importAlias, true, always);
	const left = findings.filter(({ finding }) => !finding.fixable);
	if (visit === 'visited') settleRewrite(tree, REWRITE, left.filter(({ finding }) => !finding.advisory).length);
	return { changed, reports: left.map(({ file, finding }) => describeFieldFinding(file, finding)) };
}

export const field2Healthcheck: Healthcheck = {
	name: 'Field, forms, label, input and textarea',
	detect(tree, failure, skip, { importAlias }) {
		const { visit, findings } = runFieldMigration(tree, importAlias, false);
		for (const { file, finding } of findings)
			failure(
				describeFieldFinding(file, finding),
				finding.advisory ? HealthcheckSeverity.Warning : HealthcheckSeverity.Error,
				finding.fixable,
			);
		if (visit === 'unused') skip(SKIP_REASON);
		else if (visit === 'applied') skip(REWRITE_APPLIED_REASON);
		else settleRewrite(tree, REWRITE, findings.filter(({ finding }) => !finding.advisory).length);
	},
	fix(tree, { importAlias }) {
		migrateFieldForms(tree, importAlias);
		return true;
	},
	prompt:
		'Would you like to move the 1.x field, forms, label, input and textarea imports to field-next, input-next, label-next and textarea-next, and keep the 1.x error timing in the application config?',
};
