import { type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { basename, dirname, join } from 'node:path/posix';
import { ownedHelmCopies } from '../../../utils/helm-files';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import accordionMap from '../migrations/accordion-1x.json';
import collapsibleMap from '../migrations/collapsible-1x.json';
import dialogMap from '../migrations/dialog-1x.json';
import popoverMap from '../migrations/popover-1x.json';
import sheetMap from '../migrations/sheet-1x.json';
import tabsMap from '../migrations/tabs-1x.json';
import { findBrainSelectors, findBrainSymbols, helmMoveOf, type TemplateUse } from '../utils/brain-part-symbols';
import { BRAIN_PARTS, type BrainPart, type BrainPartFinding, type Edit, isHelmContent } from '../utils/brain-parts';
import { componentOf, importsRewrite, isRewriteReleased } from '../utils/rewrite-files';
import { lineOf, scanTemplateTags, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';
import { applySheetEdits, findSheetSideMigrations } from './sheet-2';

export { BRAIN_PARTS } from '../utils/brain-parts';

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
const SHEET_PORTAL = '*brnSheetPortal';
/** The component of a template and how the workspace is set up, for what a template alone does not say. */
export interface BrainPartContext {
	/** Whether the workspace is on brain 2.0. Before that only imports of a `-next` entry point are renamed. */
	released: boolean;
	importAlias: string;
	/** The TypeScript file of a template, or null when the text is that file or has none. */
	component: string | null;
	/** The template files of a TypeScript file. */
	templates: readonly string[];
}

const DEFAULT_CONTEXT: BrainPartContext = {
	released: true,
	importAlias: '@spartan-ng/helm',
	component: null,
	templates: [],
};

const isTemplateOf = (attribute: TemplateAttribute, part: BrainPart) =>
	attribute.kind === 'star' && attribute.name === `brn${part.from}`;

/** Lists the 1.x content parts of the named libraries in a template or a TypeScript file. */
export function findBrainParts(
	text: string,
	libraries: readonly string[],
	typescript: boolean,
	context: BrainPartContext = DEFAULT_CONTEXT,
): BrainPartFinding[] {
	const parts = BRAIN_PARTS.filter((part) => libraries.includes(part.library));
	const component = typescript ? text : (context.component ?? '');
	const findings = [
		...templateParts(text, parts, component, context.released),
		...elementParts(text, libraries),
		...unquotedParts(text, parts),
	].map((finding) => (isUnclear(component, finding, context.released) ? withoutEdits(finding) : finding));
	if (typescript) {
		const tags = [text, ...context.templates].flatMap(scanTemplateTags);
		const templateUse = (part: BrainPart) => templateUseOf(tags, part);
		findings.push(...findBrainSymbols(text, parts, { ...context, templateUse }));
		if (context.released) findings.push(...findBrainSelectors(text, parts, true));
	}
	return findings.sort((a, b) => a.start - b.start);
}

/** Lists the selectors of 1.x content parts in a style sheet. */
export const findBrainStyles = (text: string): BrainPartFinding[] =>
	findBrainSelectors(text, BRAIN_PARTS, false).sort((a, b) => a.start - b.start);

function templateUseOf(tags: readonly TemplateTag[], part: BrainPart): TemplateUse {
	const contents = tags.filter((tag) => tag.attributes.some((attribute) => isTemplateOf(attribute, part)));
	const isOther = (name: string) => name.startsWith(`brn${part.name}`) && name !== `brn${part.from}`;
	return {
		brain: contents.some((tag) => !isHelmContent(tag, part)),
		helm: contents.some((tag) => isHelmContent(tag, part)),
		otherParts: tags.some(
			(tag) =>
				tag.name === `brn-${part.library}` ||
				tag.name.startsWith(`brn-${part.library}-`) ||
				tag.attributes.some(({ name, value }) => isOther(name) || isOther(value ?? '')),
		),
	};
}

/** Before 2.0 a template part has two meanings when its component imports the library from both entry points. */
function isUnclear(component: string, finding: BrainPartFinding, released: boolean): boolean {
	if (released || finding.edits.length === 0) return false;
	const part = BRAIN_PARTS.find(({ name }) => new RegExp(`brn-?${name}`, 'i').test(finding.found));
	const imports = (entry: string) => new RegExp(`from\\s+['"]@spartan-ng/brain/${entry}['"]`).test(component);
	return part !== undefined && imports(part.library) && imports(`${part.library}-next`);
}

const withoutEdits = (finding: BrainPartFinding): BrainPartFinding => ({
	...finding,
	text:
		`${finding.text} when it is the 2.0 part, but the component imports both versions. ` +
		'Fix: `rename it by hand on the 2.0 parts, or move the whole component to the -next entry point`',
	edits: [],
});

export function applyBrainParts(text: string, findings: readonly BrainPartFinding[]): string {
	return findings
		.flatMap((finding) => finding.edits)
		.sort((a, b) => b.start - a.start)
		.reduce((result, edit) => result.slice(0, edit.start) + edit.text + result.slice(edit.end), text);
}

function templateParts(
	text: string,
	parts: readonly BrainPart[],
	component: string,
	released: boolean,
): BrainPartFinding[] {
	const tabs = parts.some((part) => part.library === 'tabs');
	return scanTemplateTags(text).flatMap((tag) =>
		tag.attributes.flatMap((attribute) => {
			const part = parts.find(({ from }) => `brn${from}` === attribute.name);
			const reference = parts.find(({ from }) => attribute.kind === 'ref' && `brn${from}` === attribute.value);
			const finding = (written: string, edits: Edit[]): BrainPartFinding => ({
				start: attribute.start,
				found: attribute.raw,
				text: written,
				edits,
			});
			if (reference !== undefined) {
				if (reference.portal !== null) return [];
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
			if (attribute.kind === 'star' && part.portal !== null) {
				if (isHelmContent(tag, part)) {
					const move = helmMoveOf(component, part, released);
					if (move === 'elsewhere') return [];
					const helmPortal = `*hlm${part.portal}`;
					if (move === 'move') {
						const edit = { start: attribute.start, end: attribute.nameEnd, text: helmPortal };
						return [finding(`becomes ${helmPortal}, the portal of the helm content`, [edit])];
					}
					return [
						finding(
							`becomes ${helmPortal}, but the component does not import it, or uses Brn${part.from} in another way. ` +
								`Fix: \`write ${helmPortal}, and import Hlm${part.name}Imports where the component gets its parts\``,
							[],
						),
					];
				}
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
					finding(`becomes ${name} with ${portal}`, [
						{ start: attribute.start, end: attribute.nameEnd, text: `${name} ${portal}` },
					]),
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

/** An attribute without quotes, which the template scanner does not read. */
function unquotedParts(text: string, parts: readonly BrainPart[]): BrainPartFinding[] {
	return parts.flatMap((part) =>
		[...text.matchAll(new RegExp(`<[^<>]*\\s(brn${part.from}=[^\\s"'\`<>]+)`, 'g'))].map((match) => ({
			start: match.index + match[0].length - match[1].length,
			found: match[1],
			text: 'has a value without quotes. Fix: `write the value in quotes, and run the health check again`',
			edits: [],
		})),
	);
}

function elementParts(text: string, libraries: readonly string[]): BrainPartFinding[] {
	return [...text.matchAll(PANEL_ELEMENT)]
		.filter((match) => libraries.includes(match[1]))
		.map((match) => {
			const end = match.index + match[0].length;
			const written = `${match[0].slice(0, -'content'.length)}panel`;
			return {
				start: match.index,
				found: match[0],
				text: `becomes ${written}`,
				edits: [{ start: match.index, end, text: written }],
			};
		});
}

interface ReadFile {
	file: string;
	contents: string;
	findings: BrainPartFinding[];
}

/**
 * The files that run on 2.0 with their findings: for every library once brain is 2.0, and before that only for
 * those whose `-next` entry point the component of the file imports. Helm files are the CLI's own.
 */
function filesToRead(tree: Tree, importAlias: string): ReadFile[] {
	const files: ReadFile[] = [];
	const released = isRewriteReleased(tree);
	const owned = ownedHelmCopies(tree);
	visitNotIgnoredFiles(tree, '/', (file) => {
		if (basename(file).startsWith('hlm-') || owned(file)) return;
		const isStyle = /\.(css|scss|sass|less)$/.test(file);
		if (isStyle ? !released : !/\.(ts|html)$/.test(file)) return;
		const contents = tree.read(file, 'utf-8');
		if (!contents || !/content|brnTabs|hlmTabs/i.test(contents)) return;
		if (isStyle) {
			files.push({ file, contents, findings: findBrainStyles(contents) });
			return;
		}
		const libraries = LIBRARIES.filter((library) => released || importsRewrite(tree, file, library));
		const typescript = file.endsWith('.ts');
		const component = typescript ? null : componentOf(tree, file);
		const templates = typescript ? templatesOf(tree, file, contents) : [];
		const context = { released, importAlias, component, templates };
		files.push({ file, contents, findings: findBrainParts(contents, libraries, typescript, context) });
	});
	return files;
}

/** The template files a TypeScript file names, and the one beside it. */
function templatesOf(tree: Tree, file: string, contents: string): string[] {
	const named = [...contents.matchAll(/templateUrl:\s*['"`]([^'"`]+)['"`]/g)].map(([, url]) =>
		join(dirname(file), url),
	);
	return [...new Set([file.replace(/\.ts$/, '.html'), ...named])]
		.filter((path) => tree.exists(path))
		.map((path) => tree.read(path, 'utf-8') ?? '');
}

/**
 * The sheet check writes no side on a `*brnSheetContent`, because only the popup takes one. Once that template
 * is a popup its sheet gets the side it had in 1.x, or it would open on the right.
 */
function withSheetSide(text: string, findings: readonly BrainPartFinding[]): string {
	const converted = findings.some(({ edits }) => edits.some((edit) => edit.text.includes(SHEET_PORTAL)));
	return converted ? applySheetEdits(text, findSheetSideMigrations(text)) : text;
}

export const brainParts2Healthcheck: Healthcheck = {
	name: 'Brain part names 2.0',
	detect(tree, failure, _, { importAlias }) {
		for (const { file, contents, findings } of filesToRead(tree, importAlias)) {
			for (const { start, found, text, edits } of findings) {
				failure(`${file}:${lineOf(contents, start)} ${found} ${text}.`, HealthcheckSeverity.Error, edits.length > 0);
			}
		}
	},
	fix(tree, { importAlias }) {
		for (const { file, contents, findings } of filesToRead(tree, importAlias)) {
			const fixed = withSheetSide(applyBrainParts(contents, findings), findings);
			if (fixed !== contents) tree.write(file, fixed);
		}
		return true;
	},
	prompt:
		'Would you like to rename the brain content parts to their 2.0 names (Popup and Panel), and to write the 1.x side on each sheet whose template becomes a popup?',
};
