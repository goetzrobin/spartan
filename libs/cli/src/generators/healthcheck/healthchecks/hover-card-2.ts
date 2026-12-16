import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import map from '../migrations/hover-card-1x.json';
import {
	type AddFinding,
	applyEdits,
	closeTagStart,
	closingOf,
	dataStateVariants,
	describeFinding,
	type Edit,
	hasAttribute,
	insideForm,
	type MigrationFinding,
	openTagEnd,
	removeAttribute,
	renameAttribute,
	rowsById,
	skipReason,
	visitMigratable,
} from '../utils/overlay-migration';
import { lineOf, scanTemplateTags, type TemplateAttribute, type TemplateTag } from '../utils/template-tags';

const rows = rowsById(map);
const MENTIONS = /hover-?card/i;

const ROOT_TAGS = ['hlm-hover-card', 'brn-hover-card'];
const ROOT_ATTRIBUTES = ['hlmHoverCard', 'brnHoverCard'];
const TRIGGER_FOR = ['hlmHoverCardTriggerFor', 'brnHoverCardTriggerFor'];
const TRIGGER_ATTRIBUTES = ['hlmHoverCardTrigger', 'brnHoverCardTrigger', ...TRIGGER_FOR];
const PORTALS = ['hlmHoverCardPortal', 'brnHoverCardPortal', 'brnHoverCardContent'];
const CONTENTS = ['hlmHoverCardContent', 'brnHoverCardContent'];

const DELAYS: Record<string, { row: string; to: string }> = {
	showDelay: { row: 'trigger-show-delay', to: 'delay' },
	hideDelay: { row: 'trigger-hide-delay', to: 'closeDelay' },
};
/** Inputs of the 1.x trigger that the root has in 2.0. */
const ROOT_INPUTS: Record<string, { row: string; to: string }> = {
	align: { row: 'trigger-align', to: 'side' },
	sideOffset: { row: 'trigger-side-offset', to: 'sideOffset' },
};

const PROVIDE = 'provideBrnHoverCardDefaultOptions';
const SYMBOL_REPORTS: Record<string, string> = {
	injectBrnHoverCardDefaultOptions: 'sym-inject-default-options',
	BrnHoverCardDefaultOptions: 'sym-default-options-type',
	defaultOptions: 'sym-default-options',
	BrnHoverCardOptions: 'sym-options-type',
	BrnHoverCardContentService: 'sym-content-service',
};
const BRAIN_IMPORT = /\bimport\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]@spartan-ng\/brain\/hover-card['"]/g;
/** An object literal with plain names as keys, and numbers or names as values. */
const PLAIN_LITERAL = /^\s*\{\s*(?:\w+\s*:\s*[\w$.]+\s*(?:,\s*|(?=\})))*\}\s*,?\s*$/;

/** The ids of the map rows this health check looks for. */
export const HOVER_CARD_ROWS_COVERED: string[] = [
	...Object.values(DELAYS).map(({ row }) => row),
	...Object.values(ROOT_INPUTS).map(({ row }) => row),
	...Object.values(SYMBOL_REPORTS),
	'trigger-animation-delay',
	'trigger-for',
	'sym-provide-default-options',
	'attr-data-state',
	'attr-data-slot',
	'members-trigger',
	'members-content',
	'form-isolation',
	// `brainParts2Healthcheck` rewrites the brain content and its class.
	'content-structural',
	'sym-content',
];

interface Root {
	tag: TemplateTag;
	/** The offsets of the content of the element. */
	start: number;
	end: number;
	triggers: TemplateTag[];
}

export function findHoverCardMigrations(text: string): MigrationFinding[] {
	const findings: MigrationFinding[] = [];
	const add: AddFinding = (row, offset, found, edits) =>
		findings.push({ row, line: lineOf(text, offset), found, edits });

	const tags = scanTemplateTags(text);
	const roots = rootsOf(text, tags);
	for (const tag of tags) {
		if (hasAttribute(tag, ...TRIGGER_ATTRIBUTES)) trigger(text, tag, rootOf(roots, tag), add);
		const helmContent = tag.name === 'hlm-hover-card-content' || hasAttribute(tag, 'hlmHoverCardContent');
		for (const attribute of tag.attributes) {
			const { name, kind, value, raw, start } = attribute;
			if (PORTALS.includes(name) && (kind === 'star' || tag.name === 'ng-template') && insideForm(text, start)) {
				add('form-isolation', start, `${raw} inside a <form>`);
			}
			if (helmContent && name === 'class' && kind === 'plain' && value) {
				for (const finding of dataStateVariants(attribute, value, false)) add('attr-data-state', ...finding);
			}
			if (kind === 'ref' && value !== null && CONTENTS.includes(value)) {
				const read = new RegExp(`(?<![\\w$.])${name.replaceAll('$', '\\$')}\\.(?:state|side)\\(`, 'g');
				for (const use of text.matchAll(read)) add('members-content', use.index, `${use[0]})`);
			}
		}
	}

	for (const use of text.matchAll(/\[data-slot=["']?hover-card["']?\]/g)) add('attr-data-slot', use.index, use[0]);
	if (/HoverCardTrigger\b/.test(text)) {
		for (const use of text.matchAll(/\.(?:hovered\$|focused\$|showing\$|mutableBrnHoverCardTriggerFor)(?![\w$])/g)) {
			add('members-trigger', use.index, use[0]);
		}
	}
	symbols(text, add);
	return findings.sort((a, b) => a.line - b.line);
}

function rootsOf(text: string, tags: TemplateTag[]): Root[] {
	const isTrigger = (tag: TemplateTag) => hasAttribute(tag, ...TRIGGER_ATTRIBUTES);
	const roots = tags
		.filter((tag) => ROOT_TAGS.includes(tag.name) || hasAttribute(tag, ...ROOT_ATTRIBUTES))
		.map((tag): Root => ({ tag, start: openTagEnd(text, tag) + 1, end: closeTagStart(text, tag), triggers: [] }));
	for (const tag of tags.filter(isTrigger)) rootOf(roots, tag)?.triggers.push(tag);
	return roots;
}

/** The innermost hover card around an element. */
function rootOf(roots: Root[], tag: TemplateTag): Root | undefined {
	return roots.filter((root) => root.start <= tag.start && tag.start < root.end).at(-1);
}

function trigger(text: string, tag: TemplateTag, root: Root | undefined, add: AddFinding): void {
	for (const attribute of tag.attributes) {
		const { name, kind, raw, start } = attribute;
		if (TRIGGER_FOR.includes(name)) add('trigger-for', start, raw);
		if (kind !== 'plain' && kind !== 'input') continue;
		const delay = DELAYS[name];
		if (delay) add(delay.row, start, raw, [renameAttribute(attribute, delay.to)]);
		if (name === 'animationDelay') add('trigger-animation-delay', start, raw, [removeAttribute(text, attribute)]);
		const input = ROOT_INPUTS[name];
		if (input) add(input.row, start, raw, moveToRoot(text, tag, attribute, root, input.to));
	}
}

/**
 * The edits that move an input of the trigger to its root, or none when that can change what it does:
 * another trigger shares the root, the root has the input, or the value can read a variable that the
 * template declares between the root and the trigger.
 */
function moveToRoot(
	text: string,
	tag: TemplateTag,
	attribute: TemplateAttribute,
	root: Root | undefined,
	to: string,
): Edit[] | undefined {
	if (root === undefined || root.triggers.length !== 1 || hasAttribute(root.tag, to)) return undefined;
	if (hasAttribute(tag, ...TRIGGER_FOR)) return undefined;
	const declares = tag.attributes.some(({ kind }) => kind === 'star' || kind === 'ref');
	const isBound = attribute.kind === 'input';
	if (isBound && (declares || /[@*#]|\blet-|<ng-template\b/.test(text.slice(root.start, tag.start)))) return undefined;

	const marker = root.tag.attributes.find(({ name }) => ROOT_ATTRIBUTES.includes(name));
	const at = marker?.end ?? root.tag.start + 1 + root.tag.name.length;
	const written = text.slice(attribute.start, attribute.end).replace(attribute.name, to);
	return [removeAttribute(text, attribute), { start: at, end: at, text: ` ${written}` }];
}

function symbols(text: string, add: AddFinding): void {
	for (const statement of text.matchAll(BRAIN_IMPORT)) {
		const names = statement.index + statement[0].indexOf('{') + 1;
		for (const name of statement[1].matchAll(/(?<![\w$]|\bas\s+)[\w$]+/g)) {
			const row = SYMBOL_REPORTS[name[0]];
			if (row) add(row, names + name.index, name[0]);
			if (name[0] === PROVIDE) provide(text, names + name.index, add);
		}
	}
}

/** Renames the config function and its keys when every use is a call with only delays in a plain literal. */
function provide(text: string, imported: number, add: AddFinding): void {
	const uses = [...text.matchAll(new RegExp(`(?<![\\w$])${PROVIDE}(?![\\w$])`, 'g'))].map((use) => use.index);
	const calls = uses.filter((use) => use !== imported).map((use) => ({ use, edits: configEdits(text, use) }));
	const aliased = /^\s+as\s/.test(text.slice(imported + PROVIDE.length));
	const certain = !aliased && calls.every(({ edits }) => edits !== null);
	const row = 'sym-provide-default-options';
	const name = (start: number): Edit => ({
		start,
		end: start + PROVIDE.length,
		text: rows.get(row)?.to ?? PROVIDE,
	});
	add(row, imported, PROVIDE, certain ? [name(imported)] : undefined);
	for (const { use, edits } of calls) add(row, use, PROVIDE, certain ? [name(use), ...(edits ?? [])] : undefined);
}

function configEdits(text: string, use: number): Edit[] | null {
	const start = use + PROVIDE.length + 1;
	if (text[start - 1] !== '(') return null;
	const literal = text.slice(start, closingOf(text, start, '(', ')') - 1);
	if (!PLAIN_LITERAL.test(literal)) return null;

	const edits: Edit[] = [];
	const keys = [...literal.matchAll(/(\w+)\s*:\s*[\w$.]+/g)];
	for (const [index, key] of keys.entries()) {
		const at = start + key.index;
		if (key[1] === 'animationDelay') {
			const next = keys[index + 1];
			const previous = keys[index - 1];
			const from = next || !previous ? at : start + previous.index + previous[0].length;
			edits.push({ start: from, end: next ? start + next.index : at + key[0].length, text: '' });
		} else if (DELAYS[key[1]]) {
			edits.push({ start: at, end: at + key[1].length, text: DELAYS[key[1]].to });
		} else {
			return null;
		}
	}
	return edits;
}

export const hoverCard2Healthcheck: Healthcheck = {
	name: 'Hover card 2.0',
	detect(tree, failure, skip) {
		const reason = skipReason(tree);
		if (reason) return skip(reason);

		visitMigratable(tree, MENTIONS, (file, contents) => {
			for (const finding of findHoverCardMigrations(contents)) {
				failure(describeFinding(rows, file, finding), HealthcheckSeverity.Error, finding.edits !== undefined);
			}
		});
	},
	fix(tree) {
		if (skipReason(tree)) return false;

		visitMigratable(tree, MENTIONS, (file, contents) => {
			const fixed = applyEdits(contents, findHoverCardMigrations(contents));
			if (fixed !== contents) tree.write(file, fixed);
		});
		return true;
	},
	prompt: 'Would you like to apply the hover card 2.0 changes that need no decision?',
};
