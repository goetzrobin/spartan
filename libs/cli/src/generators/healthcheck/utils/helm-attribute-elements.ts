import { closeTagStart } from './overlay-migration';
import { scanTemplateTags, type TemplateAttribute, type TemplateTag } from './template-tags';

/** The text with the same offsets, without its HTML comments. A `'<!--'` is a string of TypeScript and not a comment. */
function withoutComments(text: string): string {
	let result = '';
	let offset = 0;
	for (const { index } of text.matchAll(/<!--(?!['"`])/g)) {
		if (index < offset) continue;
		const close = text.indexOf('-->', index);
		if (close === -1) break;
		result += text.slice(offset, index) + ' '.repeat(close + 3 - index);
		offset = close + 3;
	}
	return result + text.slice(offset);
}

/** The text to scan, where a quote that a string of TypeScript escapes (`"<brn-radio value=\"a\">"`) is a quote. */
const readable = (text: string): string => withoutComments(text).replace(/\\(["'])/g, ' $1');

const helmAttribute = (tag: TemplateTag, attribute: string): TemplateAttribute | undefined =>
	tag.attributes.find(({ name, kind, value }) => name === attribute && kind === 'plain' && value === null);

/** The brain elements that an early 1.x release styled with a helm attribute, as `<brn-radio hlm>`. */
export function elementsStyledBy(text: string, element: string, attribute: string): TemplateTag[] {
	return scanTemplateTags(readable(text)).filter(
		(tag) => tag.name === element && helmAttribute(tag, attribute) !== undefined,
	);
}

/** Writes them as the helm element, with the closing tag of each. The same brain element without the attribute stays. */
export function toHelmElements(text: string, element: string, attribute: string): string {
	const helm = element.replace(/^brn-/, 'hlm-');
	const source = readable(text);
	let result = text;
	const replace = (start: number, end: number, replacement: string) => {
		result = result.slice(0, start) + replacement + result.slice(end);
	};
	const edits = elementsStyledBy(text, element, attribute).flatMap((tag) => {
		const styled = helmAttribute(tag, attribute);
		const close = closeTagStart(source, tag);
		const nameEnd = tag.start + 1 + element.length;
		return [
			{ start: tag.start + 1, end: nameEnd, text: helm },
			// one space between two attributes, and the helm attribute goes with the space before it
			...tag.attributes.map((current, index) => {
				const start = tag.attributes[index - 1]?.end ?? nameEnd;
				if (current === styled) return { start, end: current.end, text: '' };
				return { start, end: current.start, text: start === current.start ? '' : ' ' };
			}),
			...(close === -1 ? [] : [{ start: close + 2, end: close + 2 + element.length, text: helm }]),
		];
	});
	// from the end, so that the offsets of the others stay
	for (const edit of edits.sort((a, b) => b.start - a.start)) replace(edit.start, edit.end, edit.text);
	return result;
}
