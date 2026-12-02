import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as path from 'node:path';
import type { ComponentApi } from './api-markdown';
import { readPageSource } from './page-source';
import { templateMarkdown } from './template-markdown';

export interface DocsPage {
	readonly route: string;
	readonly file: string;
}

const docsSections = ['components', 'documentation', 'stack'];

export function docsRoute(pagesDir: string, file: string): string {
	const parts = path
		.relative(pagesDir, file)
		.split(path.sep)
		.filter((part) => !/^\(.*\)$/.test(part));
	const last = parts.pop()?.replace(/\.page\.ts$/, '') ?? '';
	if (last !== 'index' && !/^\(.*\)$/.test(last)) parts.push(last);
	return `/${parts.join('/')}`;
}

export function docsPages(pagesDir: string): DocsPage[] {
	return readdirSync(pagesDir, { recursive: true, encoding: 'utf8' })
		.filter((file) => file.endsWith('.page.ts'))
		.map((file) => path.join(pagesDir, file))
		.map((file) => ({ route: docsRoute(pagesDir, file), file }))
		.filter((page) => docsSections.some((section) => page.route.startsWith(`/${section}/`)))
		.filter((page) => !page.route.includes('['))
		.sort((a, b) => a.route.localeCompare(b.route));
}

function slice<T>(file: string, slug: string): T | null {
	if (!existsSync(file)) return null;
	const data: Record<string, T | undefined> = JSON.parse(readFileSync(file, 'utf8'));
	return data[slug] ?? null;
}

export function pageMarkdown(file: string, dataDir: string): string | null {
	const page = readPageSource(file);
	if (page === null) return null;
	const slug = page.slug;
	const snippets =
		slug === null
			? null
			: slice<Record<string, string>>(path.join(dataDir, 'primitives-snippets', `${slug}.json`), slug);
	const api = slug === null ? null : slice<ComponentApi>(path.join(dataDir, 'ui-api', `${slug}.json`), slug);
	return templateMarkdown(page.template, { code: page.code, snippets: snippets ?? {}, api, primitive: slug });
}

export function llmsIndex(pages: readonly DocsPage[], siteUrl: string): string {
	const lines = pages.map((page) => {
		const description = readPageSource(page.file)?.description;
		const name = page.route.split('/').at(-1) ?? page.route;
		return `- [${name}](${siteUrl}${page.route}.md)${description ? `: ${description}` : ''}`;
	});
	return `# spartan/ui\n\n> Accessible Angular UI primitives (brain) and styled components (helm) you copy into your app.\n\nEvery docs page is also available as markdown: add \`.md\` to its URL.\n\n## Docs\n\n${lines.join('\n')}\n`;
}
