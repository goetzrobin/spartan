import type { Plugin } from 'vite';
import { docsPages, llmsIndex, pageMarkdown } from './docs-markdown';

export interface DocsMarkdownOptions {
	readonly pagesDir: string;
	readonly dataDir: string;
	readonly siteUrl: string;
}

function markdownFor(url: string, options: DocsMarkdownOptions): string | null {
	const pages = docsPages(options.pagesDir);
	if (url === '/llms.txt') return llmsIndex(pages, options.siteUrl);
	const page = pages.find((candidate) => `${candidate.route}.md` === url);
	return page === undefined ? null : pageMarkdown(page.file, options.dataDir);
}

export function docsMarkdown(options: DocsMarkdownOptions): Plugin {
	return {
		name: 'spartan-docs-markdown',
		configureServer(server) {
			server.middlewares.use((req, res, next) => {
				const url = req.url?.split('?')[0] ?? '';
				const markdown = url.endsWith('.md') || url === '/llms.txt' ? markdownFor(url, options) : null;
				if (markdown === null) {
					next();
					return;
				}
				res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
				res.end(markdown);
			});
		},
		applyToEnvironment(environment) {
			return environment.name === 'client';
		},
		generateBundle() {
			const pages = docsPages(options.pagesDir);
			for (const page of pages) {
				const markdown = pageMarkdown(page.file, options.dataDir);
				if (markdown !== null)
					this.emitFile({ type: 'asset', fileName: `${page.route.slice(1)}.md`, source: markdown });
			}
			this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsIndex(pages, options.siteUrl) });
		},
	};
}
