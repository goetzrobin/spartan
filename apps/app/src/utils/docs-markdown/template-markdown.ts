import {
	type TmplAstBoundAttribute,
	TmplAstElement,
	TmplAstForLoopBlock,
	TmplAstIfBlock,
	type TmplAstNode,
	TmplAstSwitchBlock,
	TmplAstTemplate,
	TmplAstText,
	parseTemplate,
} from '@angular/compiler';
import { type InstallPackage, packageInstallCommands } from '../../app/shared/layout/package-install-commands';
import { type ComponentApi, apiMarkdown } from './api-markdown';
import type { CodeSource } from './page-source';

export interface PageData {
	readonly code: ReadonlyMap<string, CodeSource>;
	readonly snippets: Readonly<Record<string, string>>;
	readonly api: ComponentApi | null;
	readonly primitive: string | null;
}

const skipped = new Set(['spartan-page-nav', 'spartan-page-bottom-nav', 'spartan-open-in-component-button', 'button']);
const headings: Record<string, string> = { h1: '#', h2: '##', h3: '###', h4: '####' };

function attribute(element: TmplAstElement, name: string): string | null {
	return element.attributes.find((item) => item.name === name)?.value ?? null;
}

function binding(element: TmplAstElement, name: string): string | null {
	const input = element.inputs.find((item): item is TmplAstBoundAttribute => item.name === name);
	const source = input?.value;
	return source !== undefined && 'source' in source && typeof source.source === 'string' ? source.source.trim() : null;
}

function isInstallPackage(value: string): value is InstallPackage {
	return value in packageInstallCommands;
}

function language(code: string): string {
	const text = code.trimStart();
	if (text.startsWith('<')) return 'html';
	if (/^(npx|npm|pnpm|nx|ng|supabase|bun|yarn) /.test(text)) return 'sh';
	if (/^(:root|@import|@layer|@theme|@tailwind|@custom-variant|@plugin)\b/.test(text)) return 'css';
	return 'ts';
}

function fence(code: string, lang = language(code)): string {
	return `\`\`\`${lang}\n${code.replace(/^\n+|\s+$/g, '')}\n\`\`\``;
}

function inline(nodes: readonly TmplAstNode[]): string {
	return nodes
		.map((node) => {
			if (node instanceof TmplAstText) return node.value;
			if (!(node instanceof TmplAstElement)) return '';
			const text = inline(node.children).trim();
			if (node.name === 'code') return `\`${text}\``;
			if (node.name === 'strong' || node.name === 'b') return `**${text}**`;
			if (node.name === 'em' || node.name === 'i') return `*${text}*`;
			if (node.name === 'a') {
				const href = attribute(node, 'href') ?? attribute(node, 'routerLink');
				return href === null ? text : `[${text}](${href})`;
			}
			return text;
		})
		.join('')
		.replace(/\s+/g, ' ')
		.replace(/ ([.,;:!?)])(?=\s|$)/g, '$1');
}

function codeOf(element: TmplAstElement, data: PageData): string | null {
	const literal = attribute(element, 'code');
	if (literal !== null) return literal;
	const bound = binding(element, 'code');
	if (bound === null) return null;
	const source = data.code.get(bound.replace(/\(\)$/, ''));
	if (source?.kind === 'text') return source.text;
	if (source?.kind === 'snippet') return data.snippets[source.key] ?? null;
	return null;
}

function codeIn(nodes: readonly TmplAstNode[], data: PageData): string[] {
	return nodes.flatMap((node) => {
		if (!(node instanceof TmplAstElement)) return [];
		if (node.name === 'spartan-code') {
			const code = codeOf(node, data);
			return code === null ? [] : [fence(code, attribute(node, 'language') ?? undefined)];
		}
		return codeIn(node.children, data);
	});
}

function install(primitive: string): string {
	return `## Installation\n\n${fence(`npx nx g @spartan-ng/cli:ui ${primitive}`, 'sh')}\n\nWith the Angular CLI:\n\n${fence(`ng g @spartan-ng/cli:ui ${primitive}`, 'sh')}`;
}

function element(node: TmplAstElement, data: PageData): string[] {
	const name = node.name;
	if (skipped.has(name) || name.endsWith('-preview')) return [];
	if (attribute(node, 'spartanCodePreview') !== null || attribute(node, 'spartanRtlCodePreview') !== null) return [];
	if (name === 'spartan-section-intro') {
		const lead = attribute(node, 'lead');
		return [`# ${attribute(node, 'name') ?? ''}`, ...(lead === null ? [] : [lead])];
	}
	if (name === 'spartan-section-sub-heading') return [`## ${inline(node.children).trim()}`];
	if (name === 'spartan-header-rtl') return ['## RTL'];
	if (name in headings) return [`${headings[name]} ${inline(node.children).trim()}`];
	if (name === 'p') return [inline(node.children).trim()].filter((text) => text !== '');
	if (name === 'ul' || name === 'ol') {
		const items = node.children.filter((child): child is TmplAstElement => child instanceof TmplAstElement);
		return [
			items.map((item, index) => `${name === 'ol' ? `${index + 1}.` : '-'} ${inline(item.children).trim()}`).join('\n'),
		];
	}
	if (name === 'spartan-tabs' || name === 'spartan-code') return codeIn([node], data);
	if (name === 'spartan-install-tabs') return [install(attribute(node, 'primitive') ?? data.primitive ?? '')];
	if (name === 'spartan-package-installer-tab') {
		const pkg = attribute(node, 'package') ?? 'cli';
		return isInstallPackage(pkg) ? [fence(packageInstallCommands[pkg].npm, 'sh')] : [];
	}
	if (name === 'spartan-cli-tabs') {
		return [attribute(node, 'nxCode'), attribute(node, 'ngCode')].flatMap((code) =>
			code === null ? [] : [fence(code, 'sh')],
		);
	}
	if (name === 'spartan-ui-api-docs') {
		const docType = attribute(node, 'docType');
		const markdown = docType === null ? null : apiMarkdown(data.api, docType);
		return markdown === null ? [] : [markdown];
	}
	return blocks(node.children, data);
}

function blocks(nodes: readonly TmplAstNode[], data: PageData): string[] {
	return nodes.flatMap((node) => {
		if (node instanceof TmplAstElement) return element(node, data);
		if (node instanceof TmplAstTemplate) return blocks(node.children, data);
		if (node instanceof TmplAstIfBlock) return blocks(node.branches[0]?.children ?? [], data);
		if (node instanceof TmplAstForLoopBlock) return blocks(node.children, data);
		if (node instanceof TmplAstSwitchBlock) return blocks(node.groups[0]?.children ?? [], data);
		if (node instanceof TmplAstText) return [node.value.trim()].filter((text) => text !== '');
		return [];
	});
}

export function templateMarkdown(template: string, data: PageData): string {
	const parsed = parseTemplate(template, 'page.html', { preserveWhitespaces: false });
	if (parsed.errors !== null && parsed.errors.length > 0) {
		throw new Error(`Cannot read the page template: ${parsed.errors.map((error) => error.msg).join('; ')}`);
	}
	return `${blocks(parsed.nodes, data).join('\n\n')}\n`;
}
