import { promises as fs } from 'node:fs';
import * as path from 'node:path';
import type { Style } from '../../../utils/supported-styles';
import { createStyleMap, type StyleMap } from './styles/create-style-map';
import { transformStyle } from './styles/transform';

/** Where the build puts the helm templates (`<name>/files`) and the style sheets (`style-<style>.css`). */
const UI_DIR = path.join(__dirname, '..', '..', 'ui');
const TEMPLATE_SUFFIX = '.template';

const styleMaps = new Map<string, StyleMap>();

/** The classes of a style, read from its style sheet; empty when the sheet is not there. */
export async function loadStyleMap(style: Style, stylesDir = UI_DIR): Promise<StyleMap> {
	const key = `${stylesDir}|${style}`;
	const cached = styleMaps.get(key);
	if (cached) return cached;
	let styleMap: StyleMap = {};
	try {
		styleMap = createStyleMap(await fs.readFile(path.join(stylesDir, `style-${style}.css`), 'utf-8'));
	} catch {
		// no style sheet: the classes stay the placeholders
	}
	styleMaps.set(key, styleMap);
	return styleMap;
}

async function readTemplates(dir: string, relative = ''): Promise<Record<string, string>> {
	const files: Record<string, string> = {};
	for (const entry of await fs.readdir(path.join(dir, relative), { withFileTypes: true })) {
		const child = relative ? `${relative}/${entry.name}` : entry.name;
		if (entry.isDirectory()) Object.assign(files, await readTemplates(dir, child));
		else
			files[child.endsWith(TEMPLATE_SUFFIX) ? child.slice(0, -TEMPLATE_SUFFIX.length) : child] = await fs.readFile(
				path.join(dir, child),
				'utf-8',
			);
	}
	return files;
}

/** The paths, from the library's `src` folder, of the files the `ui` generator writes for a helm library. */
export async function helmTemplatePaths(name: string, libsDir = path.join(UI_DIR, 'libs')): Promise<string[]> {
	return Object.keys(await readTemplates(path.join(libsDir, name, 'files')));
}

/** The templates of a helm library as a release without a style wrote them: the alias filled in, the placeholders kept. */
export async function unstyledHelmLibrary(
	name: string,
	importAlias: string,
	libsDir = path.join(UI_DIR, 'libs'),
): Promise<Record<string, string>> {
	const templates = Object.entries(await readTemplates(path.join(libsDir, name, 'files')));
	return Object.fromEntries(
		templates.map(([file, text]) => [file, text.replaceAll('<%- importAlias %>', importAlias)]),
	);
}

/** The names of the helm libraries this CLI has templates for. */
export async function helmLibraryNames(libsDir = path.join(UI_DIR, 'libs')): Promise<string[]> {
	const entries = await fs.readdir(libsDir, { withFileTypes: true });
	return entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name);
}

/**
 * The files the `ui` generator writes for a helm library, by their path from the library's `src`
 * folder, exactly as it writes them: the import alias filled in and the classes of the style applied.
 */
export async function renderHelmLibrary(
	name: string,
	importAlias: string,
	styleMap: StyleMap,
	libsDir = path.join(UI_DIR, 'libs'),
): Promise<Record<string, string>> {
	const templates = await readTemplates(path.join(libsDir, name, 'files'));
	const rendered: Record<string, string> = {};
	for (const [file, template] of Object.entries(templates)) {
		rendered[file] = await transformStyle(template.replaceAll('<%- importAlias %>', importAlias), { styleMap });
	}
	return rendered;
}
