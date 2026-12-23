import { closeTagStart } from './overlay-migration';
import { scanTemplateTags, type TemplateTag } from './template-tags';

/** The brain elements that an early 1.x release styled with a helm attribute, as `<brn-radio hlm>`. */
export function elementsStyledBy(text: string, element: string, attribute: string): TemplateTag[] {
	return scanTemplateTags(text).filter(
		(tag) =>
			tag.name === element &&
			tag.attributes.some(({ name, kind, value }) => name === attribute && kind === 'plain' && value === null),
	);
}

/** Writes them as the helm element, with the closing tag of each. The same brain element without the attribute stays. */
export function toHelmElements(text: string, element: string, attribute: string): string {
	const helm = element.replace(/^brn-/, 'hlm-');
	let result = text;
	// from the end, so that the offsets of the others stay
	for (const tag of elementsStyledBy(text, element, attribute).reverse()) {
		const close = closeTagStart(result, tag);
		if (close !== -1) result = `${result.slice(0, close)}</${helm}${result.slice(close + element.length + 2)}`;
		const end = result.indexOf('>', tag.attributes.at(-1)?.end ?? tag.start) + 1;
		const opening = result
			.slice(tag.start, end)
			.replace(/\s+/g, ' ')
			.replace(`<${element}`, `<${helm}`)
			.replace(new RegExp(` ${attribute}(?=[\\s/>])`), '')
			.replace(/\s+>/g, '>');
		result = result.slice(0, tag.start) + opening + result.slice(end);
	}
	return result;
}
