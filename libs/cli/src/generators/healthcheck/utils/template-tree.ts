import { scanTemplateTags, type TemplateTag, VOID_ELEMENTS } from './template-tags';

export interface TemplateElement {
	tag: TemplateTag;
	/** The elements around this one in the same template, the nearest first. */
	ancestors: TemplateTag[];
}

const TOKEN = /<(\/?)([A-Za-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;

/**
 * Lists the elements of one template with the elements they are written in. Give it text without
 * comments, of one template only (`templateTextsOf`). A closing tag also closes what is still open inside its
 * element; a closing tag without an opening one is ignored.
 */
export function elementsOf(template: string): TemplateElement[] {
	const tags = new Map(scanTemplateTags(template).map((tag) => [tag.start, tag]));
	const elements: TemplateElement[] = [];
	const open: { name: string; tag: TemplateTag | undefined }[] = [];
	for (const { 1: closing, 2: written, 3: rest, index } of template.matchAll(TOKEN)) {
		const name = written.toLowerCase();
		if (closing) {
			const opened = open.map((element) => element.name).lastIndexOf(name);
			if (opened !== -1) open.length = opened;
			continue;
		}
		const tag = tags.get(index);
		if (tag !== undefined) {
			elements.push({ tag, ancestors: open.flatMap((element) => element.tag ?? []).reverse() });
		}
		if (!rest.endsWith('/') && !VOID_ELEMENTS.has(name)) open.push({ name, tag });
	}
	return elements;
}
