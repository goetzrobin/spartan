import { type APIComponent, type APIInfo, type CodeBlock, fetchContent, generateCodeId } from './utils.js';

const languages: Record<string, string> = { ts: 'typescript', sh: 'bash', js: 'javascript' };

/**
 * Fetch the markdown version of a spartan.ng page (`<url>.md`). Returns null when the site does not
 * serve one yet, so callers can fall back to the HTML page.
 */
export async function fetchMarkdown(url: string): Promise<string | null> {
	try {
		const text = await fetchContent(`${url}.md`, 'html', true);
		return text.trimStart().startsWith('<') ? null : text;
	} catch {
		return null;
	}
}

interface Section {
	readonly heading: string;
	readonly level: number;
	readonly body: string;
}

function sections(markdown: string): Section[] {
	const result: Section[] = [];
	let current: { heading: string; level: number; lines: string[] } = { heading: '', level: 0, lines: [] };
	let fenced = false;
	for (const line of markdown.split('\n')) {
		if (line.startsWith('```')) fenced = !fenced;
		const heading = fenced ? null : /^(#{1,6}) (.*)$/.exec(line);
		if (heading === null) {
			current.lines.push(line);
			continue;
		}
		result.push({ heading: current.heading, level: current.level, body: current.lines.join('\n') });
		current = { heading: heading[2].trim(), level: heading[1].length, lines: [] };
	}
	result.push({ heading: current.heading, level: current.level, body: current.lines.join('\n') });
	return result;
}

function fences(body: string): { language: string; code: string }[] {
	return [...body.matchAll(/^```(\w*)\n([\s\S]*?)\n```$/gm)].map(([, language, code]) => ({ language, code }));
}

export function markdownCodeBlocks(markdown: string): CodeBlock[] {
	const seen = new Set<string>();
	return sections(markdown).flatMap((section) =>
		fences(section.body).flatMap(({ language, code }) => {
			const id = generateCodeId(code);
			if (seen.has(id) || code.split('\n').filter((line) => line.trim() !== '').length < 3) return [];
			seen.add(id);
			return [{ code, language: languages[language] ?? language, title: section.heading, id }];
		}),
	);
}

function tableRows(body: string, title: string): string[][] {
	const start = body.indexOf(`${title}:\n`);
	if (start === -1) return [];
	const table: string[] = [];
	for (const line of body.slice(start).split('\n').slice(1)) {
		if (line.startsWith('|')) table.push(line);
		else if (table.length > 0) break;
	}
	return table.slice(2).map((line) =>
		line
			.slice(1, -1)
			.split(/(?<!\\)\|/)
			.map((cell) => cell.trim().replace(/\\\|/g, '|').replace(/^`|`$/g, '')),
	);
}

function apiComponents(all: Section[], title: string): APIComponent[] {
	const start = all.findIndex((section) => section.level === 2 && section.heading === title);
	if (start === -1) return [];
	const end = all.findIndex((section, index) => index > start && section.level <= 2);
	return all
		.slice(start + 1, end === -1 ? undefined : end)
		.filter((section) => section.level === 3)
		.map((section) => ({
			name: section.heading,
			selector: /^Selector: `([^`]*)`/m.exec(section.body)?.[1] ?? '',
			inputs: tableRows(section.body, 'Inputs').map(([prop = '', type = '', fallback = '', description = '']) => ({
				prop,
				type,
				default: fallback,
				description,
			})),
			outputs: tableRows(section.body, 'Outputs').map(([prop = '', type = '', , description = '']) => ({
				prop,
				type,
				description,
			})),
		}));
}

export function markdownAPIInfo(markdown: string): APIInfo {
	const all = sections(markdown);
	return {
		brainAPI: apiComponents(all, 'Brain API'),
		helmAPI: apiComponents(all, 'Helm API'),
		examples: markdownCodeBlocks(markdown).map(({ title, code, language }) => ({ title, code, language })),
	};
}
