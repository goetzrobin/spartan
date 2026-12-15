import { type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { basename } from 'node:path';
import ts from 'typescript';
import { ownedHelmCopies } from '../../../utils/helm-files';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import accordionMap from '../migrations/accordion-1x.json';
import collapsibleMap from '../migrations/collapsible-1x.json';
import dialogMap from '../migrations/dialog-1x.json';
import popoverMap from '../migrations/popover-1x.json';
import sheetMap from '../migrations/sheet-1x.json';
import tabsMap from '../migrations/tabs-1x.json';
import { importsRewrite, isRewriteReleased } from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';
import { applySheetEdits, findSheetSideMigrations } from './sheet-2';

/** What the 1.x content part of one library is in 2.0. */
interface BrainPart {
	library: string;
	/** The 1.x name after `brn`, for example `DialogContent`. */
	from: string;
	/** The 2.0 name after `brn`, for example `DialogPopup`. */
	to: string;
	/** Set when 1.x wrote the part as `*brnXContent`: the template is now a part of its own. */
	portal: string | null;
}

interface Edit {
	start: number;
	end: number;
	text: string;
}

export interface BrainPartFinding {
	line: number;
	found: string;
	/** What the health check writes, or the step for a person when it writes nothing. */
	text: string;
	edits: Edit[];
	/** The popover health check reports this one. */
	reportedElsewhere: boolean;
}

const popup = (library: string, name: string): BrainPart => ({
	library,
	from: `${name}Content`,
	to: `${name}Popup`,
	portal: `${name}Portal`,
});
const panel = (library: string, name: string): BrainPart => ({
	library,
	from: `${name}Content`,
	to: `${name}Panel`,
	portal: null,
});
const lazy = (library: string, name: string): BrainPart => ({
	library,
	from: `${name}ContentLazy`,
	to: `${name}PanelLazy`,
	portal: null,
});

export const BRAIN_PARTS: readonly BrainPart[] = [
	popup('popover', 'Popover'),
	popup('dialog', 'Dialog'),
	popup('alert-dialog', 'AlertDialog'),
	popup('sheet', 'Sheet'),
	popup('hover-card', 'HoverCard'),
	panel('accordion', 'Accordion'),
	lazy('accordion', 'Accordion'),
	panel('collapsible', 'Collapsible'),
	panel('tabs', 'Tabs'),
	lazy('tabs', 'Tabs'),
];

/** The map row of each library. The hover card has no 1.x map. */
export const BRAIN_PART_ROWS: Readonly<Record<string, { map: { rows: { id: string; by?: string }[] }; row: string }>> =
	{
		popover: { map: popoverMap, row: 'content-structural' },
		dialog: { map: dialogMap, row: 'content-part' },
		'alert-dialog': { map: dialogMap, row: 'content-part' },
		sheet: { map: sheetMap, row: 'brain-content-portal' },
		accordion: { map: accordionMap, row: 'content-part' },
		collapsible: { map: collapsibleMap, row: 'content-part' },
		tabs: { map: tabsMap, row: 'content-part' },
	};

const LIBRARIES = [...new Set(BRAIN_PARTS.map((part) => part.library))];
/** The 1.x tabs take the value of a trigger and a content on their own attribute. */
const TABS_VALUES = ['brnTabsTrigger', 'brnTabsContent', 'hlmTabsTrigger', 'hlmTabsContent'];
const PANEL_ELEMENT = /<\/?brn-(accordion|collapsible)-content(?=[\s/>])/g;
const SHEET_TEMPLATE = '*brnSheetContent';
const HELM = /^hlm/i;

const isHelm = (tag: TemplateTag) =>
	HELM.test(tag.name) || tag.attributes.some((attribute) => HELM.test(attribute.name) && attribute.kind === 'plain');

/** Lists the 1.x content parts of the named libraries in a template or a TypeScript file. */
export function findBrainParts(text: string, libraries: readonly string[], typescript: boolean): BrainPartFinding[] {
	const parts = BRAIN_PARTS.filter((part) => libraries.includes(part.library));
	const findings = [...templateParts(text, parts), ...elementParts(text, libraries)];
	if (typescript) findings.push(...symbolParts(text, parts));
	return findings.sort((a, b) => a.line - b.line);
}

export function applyBrainParts(text: string, findings: readonly BrainPartFinding[]): string {
	return findings
		.flatMap((finding) => finding.edits)
		.sort((a, b) => b.start - a.start)
		.reduce((result, edit) => result.slice(0, edit.start) + edit.text + result.slice(edit.end), text);
}

function templateParts(text: string, parts: readonly BrainPart[]): BrainPartFinding[] {
	const tabs = parts.some((part) => part.library === 'tabs');
	return scanTemplateTags(text).flatMap((tag) =>
		tag.attributes.flatMap((attribute) => {
			const part = parts.find(({ from }) => `brn${from}` === attribute.name);
			const reference = parts.find(({ from }) => attribute.kind === 'ref' && `brn${from}` === attribute.value);
			const finding = (written: string, edits: Edit[]): BrainPartFinding => ({
				line: lineOf(text, attribute.start),
				found: attribute.raw,
				text: written,
				edits,
				reportedElsewhere: false,
			});
			if (reference !== undefined) {
				const name = `brn${reference.to}`;
				const end = attribute.valueStart + (attribute.value ?? '').length;
				return [finding(`becomes ${attribute.raw}="${name}"`, [{ start: attribute.valueStart, end, text: name }])];
			}
			if (attribute.kind === 'ref') return [];
			if (tabs && TABS_VALUES.includes(attribute.name) && takesValue(tag, attribute)) {
				const name = part === undefined ? attribute.name : `brn${part.to}`;
				const value = attribute.kind === 'input' ? '[value]' : 'value';
				return [
					finding(`becomes ${name} ${value}`, [
						{ start: attribute.start, end: attribute.nameEnd, text: `${name} ${value}` },
					]),
				];
			}
			if (part === undefined) return [];
			const name = `brn${part.to}`;
			if (part.portal !== null && tag.name === 'ng-template') {
				return [
					finding(
						`becomes *brn${part.portal} with ${name} on one element. ` +
							`Fix: \`put *brn${part.portal} and ${name} on the element that holds the content, and remove the ng-template\``,
						[],
					),
				];
			}
			if (attribute.kind === 'star') {
				if (part.portal === null || isHelm(tag)) return [];
				const portal = `*brn${part.portal}`;
				if (/\bclass\s*:/.test(attribute.value ?? '')) {
					return [
						finding(
							`becomes ${name} with ${portal}. The portal has no class input. ` +
								`Fix: \`write ${name} and ${portal} on the element, and the class as its own class binding\``,
							[],
						),
					];
				}
				return [
					{
						...finding(`becomes ${name} with ${portal}`, [
							{ start: attribute.start, end: attribute.nameEnd, text: `${name} ${portal}` },
						]),
						reportedElsewhere: part.library === 'popover',
					},
				];
			}
			return [
				finding(`becomes ${name}`, [
					{ start: attribute.start, end: attribute.nameEnd, text: attribute.raw.replace(attribute.name, name) },
				]),
			];
		}),
	);
}

function takesValue(tag: TemplateTag, attribute: TemplateAttribute): boolean {
	const bound = attribute.kind === 'input' || (attribute.kind === 'plain' && attribute.value !== null);
	return bound && !tag.attributes.some(({ name, kind }) => name === 'value' && (kind === 'plain' || kind === 'input'));
}

function elementParts(text: string, libraries: readonly string[]): BrainPartFinding[] {
	return [...text.matchAll(PANEL_ELEMENT)]
		.filter((match) => libraries.includes(match[1]))
		.map((match) => {
			const end = match.index + match[0].length;
			const written = `${match[0].slice(0, -'content'.length)}panel`;
			return {
				line: lineOf(text, match.index),
				found: match[0],
				text: `becomes ${written}`,
				edits: [{ start: match.index, end, text: written }],
				reportedElsewhere: false,
			};
		});
}

function symbolParts(text: string, parts: readonly BrainPart[]): BrainPartFinding[] {
	const source = ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest, true);
	return source.statements.filter(ts.isImportDeclaration).flatMap((statement) => {
		const module = ts.isStringLiteral(statement.moduleSpecifier) ? statement.moduleSpecifier.text : '';
		const bindings = statement.importClause?.namedBindings;
		if (bindings === undefined || !ts.isNamedImports(bindings)) return [];
		const imported = new Set(bindings.elements.map((element) => (element.propertyName ?? element.name).text));
		return bindings.elements.flatMap((element) => {
			const name = (element.propertyName ?? element.name).text;
			const part = parts.find(
				({ from, library }) =>
					`Brn${from}` === name && new RegExp(`^@spartan-ng/brain/${library}(-next)?$`).test(module),
			);
			if (part === undefined) return [];
			const to = `Brn${part.to}`;
			const portal = part.portal === null || imported.has(`Brn${part.portal}`) ? null : `Brn${part.portal}`;
			const added = portal === null ? '' : `, ${portal}`;
			const local = element.name.text;
			const specifier: Edit = {
				start: element.getStart(source),
				end: element.getEnd(),
				text: `${element.propertyName === undefined ? to : `${to} as ${local}`}${added}`,
			};
			const uses = identifiers(source, local, statement).flatMap((use): Edit[] => {
				const written = `${element.propertyName === undefined ? to : local}${ts.isArrayLiteralExpression(use.parent) ? added : ''}`;
				return written === local ? [] : [{ start: use.getStart(source), end: use.getEnd(), text: written }];
			});
			return [
				{
					line: lineOf(text, specifier.start),
					found: name,
					text: `becomes ${to}${portal === null ? '' : ` with ${portal}`}`,
					edits: [specifier, ...uses],
					reportedElsewhere: false,
				},
			];
		});
	});
}

/** Every use of a name outside its own import. */
function identifiers(source: ts.SourceFile, name: string, declaration: ts.Node): ts.Identifier[] {
	const found: ts.Identifier[] = [];
	const visit = (node: ts.Node): void => {
		if (node === declaration) return;
		if (ts.isIdentifier(node) && node.text === name) found.push(node);
		ts.forEachChild(node, visit);
	};
	visit(source);
	return found;
}

interface ReadFile {
	file: string;
	contents: string;
	libraries: string[];
}

/**
 * The files that run on 2.0, each with the libraries whose 2.0 parts it uses: every library once brain is
 * 2.0, and before that only those whose `-next` entry point the component of the file imports. Helm files
 * are the CLI's own.
 */
function filesToRead(tree: Tree): ReadFile[] {
	const files: ReadFile[] = [];
	const released = isRewriteReleased(tree);
	const owned = ownedHelmCopies(tree);
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (!/\.(ts|html)$/.test(file) || basename(file).startsWith('hlm-') || owned(file)) return;
		const contents = tree.read(file, 'utf-8');
		if (!contents || !/Content|brnTabs|hlmTabs|-content/.test(contents)) return;
		const libraries = LIBRARIES.filter((library) => released || importsRewrite(tree, file, library));
		if (libraries.length > 0) files.push({ file, contents, libraries });
	});
	return files;
}

/**
 * The sheet check writes no side on a `*brnSheetContent`, because only the popup takes one. Once that template
 * is a popup its sheet gets the side it had in 1.x, or it would open on the right.
 */
function withSheetSide(text: string, findings: readonly BrainPartFinding[]): string {
	const converted = findings.some(({ found, edits }) => found === SHEET_TEMPLATE && edits.length > 0);
	return converted ? applySheetEdits(text, findSheetSideMigrations(text)) : text;
}

const findingsOf = ({ file, contents, libraries }: ReadFile) =>
	findBrainParts(contents, libraries, file.endsWith('.ts'));

export const brainParts2Healthcheck: Healthcheck = {
	name: 'Brain part names 2.0',
	detect(tree, failure) {
		for (const entry of filesToRead(tree)) {
			for (const finding of findingsOf(entry).filter(({ reportedElsewhere }) => !reportedElsewhere)) {
				failure(
					`${entry.file}:${finding.line} ${finding.found} ${finding.text}.`,
					HealthcheckSeverity.Error,
					finding.edits.length > 0,
				);
			}
		}
	},
	fix(tree) {
		for (const entry of filesToRead(tree)) {
			const findings = findingsOf(entry);
			const fixed = withSheetSide(applyBrainParts(entry.contents, findings), findings);
			if (fixed !== entry.contents) tree.write(entry.file, fixed);
		}
		return true;
	},
	prompt:
		'Would you like to rename the brain content parts to their 2.0 names (Popup and Panel), and to write the 1.x side on each sheet whose template becomes a popup?',
};
