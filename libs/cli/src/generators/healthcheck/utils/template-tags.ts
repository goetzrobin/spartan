export interface TemplateAttribute {
	/** The name as written, for example `[offsetX]`, `(closed)` or `*brnPopoverContent`. */
	raw: string;
	/** The name without binding syntax, for example `offsetX`. */
	name: string;
	kind: 'plain' | 'input' | 'output' | 'two-way' | 'star' | 'ref';
	/** The value without its quotes, if it has quotes, or null when the attribute has no value. */
	value: string | null;
	/** Offsets into the scanned text. */
	start: number;
	end: number;
	nameEnd: number;
	valueStart: number;
}

export interface TemplateTag {
	name: string;
	start: number;
	attributes: TemplateAttribute[];
}

/** The elements that have no closing tag. */
export const VOID_ELEMENTS = new Set([
	'area',
	'base',
	'br',
	'col',
	'embed',
	'hr',
	'img',
	'input',
	'link',
	'meta',
	'source',
	'track',
	'wbr',
]);

// The brackets of a binding hold any character but a quote, < or >, as in `[class.w-1/2]`. The limit keeps
// a long run of [ from being read again at each of them.
const NAME = String.raw`(?:\[[^\]\s"'<>]{0,200}\]|\[(?![^\]\s"'<>]{0,200}\])|[^\s"'<>/=\[])+`;
// A value without quotes ends where it ends for Angular: at white space, a quote or one of < > / =.
const VALUE = String.raw`"[^"]*"|'[^']*'|[^\s"'<>/=]+`;
const TAG = new RegExp(String.raw`<([A-Za-z][\w-]*)((?:\s+${NAME}(?:\s*=\s*(?:${VALUE}))?)*)\s*\/?>`, 'g');
const ATTRIBUTE = new RegExp(`(${NAME})(?:(\\s*=\\s*)(${VALUE}))?`, 'g');

/**
 * Lists the opening tags in a template, or in a TypeScript file with inline templates. It reads
 * text only, so it also sees tags in strings and comments.
 */
export function scanTemplateTags(text: string): TemplateTag[] {
	const tags: TemplateTag[] = [];
	for (const tag of text.matchAll(TAG)) {
		const attributesStart = tag.index + 1 + tag[1].length;
		const attributes: TemplateAttribute[] = [];
		for (const attribute of tag[2].matchAll(ATTRIBUTE)) {
			const raw = attribute[1];
			const start = attributesStart + attribute.index;
			const written = attribute[3] ?? null;
			const quote = written !== null && /^["']/.test(written) ? 1 : 0;
			const nameEnd = start + raw.length;
			attributes.push({
				raw,
				name: raw.replace(/^(\[\(|\[|\(|\*|#|bind-|on-)/, '').replace(/(\)\]|\]|\))$/, ''),
				kind: attributeKind(raw),
				value: written === null ? null : written.slice(quote, written.length - quote),
				start,
				end: start + attribute[0].length,
				nameEnd,
				valueStart: written === null ? nameEnd : nameEnd + attribute[2].length + quote,
			});
		}
		tags.push({ name: tag[1].toLowerCase(), start: tag.index, attributes });
	}
	return tags;
}

/** Whether an attribute can apply a directive or set one of its inputs. A template reference only has its own name. */
export function bindsInput({ kind }: TemplateAttribute): boolean {
	return kind === 'plain' || kind === 'input' || kind === 'two-way';
}

function attributeKind(raw: string): TemplateAttribute['kind'] {
	if (raw.startsWith('[(')) return 'two-way';
	if (raw.startsWith('[') || raw.startsWith('bind-')) return 'input';
	if (raw.startsWith('(') || raw.startsWith('on-')) return 'output';
	if (raw.startsWith('*')) return 'star';
	if (raw.startsWith('#')) return 'ref';
	return 'plain';
}

export function lineOf(text: string, offset: number): number {
	let line = 1;
	for (let index = text.indexOf('\n'); index !== -1 && index < offset; index = text.indexOf('\n', index + 1)) line++;
	return line;
}
