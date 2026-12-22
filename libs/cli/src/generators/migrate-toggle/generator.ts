import { formatFiles, type Tree } from '@nx/devkit';
import { templateFilesOf } from '../healthcheck/utils/code-of-1x';
import { isRewriteReleased } from '../healthcheck/utils/rewrite-files';
import { visitUserFiles } from '../healthcheck/utils/user-files';
import type { MigrateToggleGeneratorSchema } from './schema';

const TAG = /<[a-z][\w-]*(?:"[^"]*"|'[^']*'|[^'">])*>/gi;
const BRN_TOGGLE = /\bbrnToggle\b/;
const HLM = /\s+hlm(?=[\s/>])/;
const BRAIN_IMPORT = /import\s*\{([^}]*)\}\s*from\s*['"]@spartan-ng\/brain\/toggle['"];?\n?/;
const BRN_CLASS = /\bBrnToggle\b/;

export async function migrateToggleGenerator(tree: Tree, { skipFormat }: MigrateToggleGeneratorSchema) {
	for (const [file, contents] of findToggleMigrations(tree)) tree.write(file, contents);

	if (!skipFormat) {
		await formatFiles(tree);
	}
}

/** `<button brnToggle hlm>` becomes `<button hlmToggle>`. 2.0 has no `hlm` attribute. */
const replaceSelector = (text: string) =>
	text.replace(TAG, (tag) =>
		BRN_TOGGLE.test(tag) && HLM.test(tag) ? tag.replace(HLM, '').replace(BRN_TOGGLE, 'hlmToggle') : tag,
	);

/** Takes `BrnToggle` out of the imports of a component or module, and out of the file when nothing else uses it. */
function removeClass(text: string): string {
	const updated = text.replace(
		/(\bimports\s*:\s*\[)([^\]]*)/g,
		(_, start: string, entries: string) => start + entries.replace(/\bBrnToggle\b,?\s?/g, ''),
	);
	if (BRN_CLASS.test(updated.replace(BRAIN_IMPORT, ''))) return updated;
	return updated.replace(BRAIN_IMPORT, (statement: string, names: string) => {
		const others = names.split(',').filter((name) => name.trim() !== '' && name.trim() !== 'BrnToggle');
		return others.length === 0 ? '' : statement.replace(names, `${others.join(',')} `);
	});
}

/**
 * The files that use the brain toggle as 1.x did beside the helm toggle, with what they become. The class goes
 * only where the helm toggle takes over and no template needs it any more.
 */
export function findToggleMigrations(tree: Tree): Map<string, string> {
	const released = isRewriteReleased(tree);
	const before = new Map<string, string>();
	visitUserFiles(tree, (file) => {
		if (!file.endsWith('.ts') && !file.endsWith('.html')) return;
		if (file.endsWith('hlm-toggle.ts') || file.endsWith('hlm-toggle-item.ts')) return;
		const contents = tree.read(file, 'utf-8');
		if (contents && (BRN_TOGGLE.test(contents) || BRN_CLASS.test(contents))) before.set(file, contents);
	});
	const after = new Map([...before].map(([file, contents]) => [file, replaceSelector(contents)]));
	const isLeft = (files: Iterable<string>) => [...files].some((file) => BRN_TOGGLE.test(after.get(file) ?? ''));

	for (const [file, contents] of before) {
		if (!/\bHlmToggle(Imports)?\b/.test(contents) || !BRN_CLASS.test(BRAIN_IMPORT.exec(contents)?.[1] ?? '')) continue;
		const own = [file, ...templateFilesOf(tree, file, contents)];
		const isConverted = own.some((path) => before.get(path) !== after.get(path));
		if (released && !isConverted) continue;
		// a module has its templates in other files
		if (isLeft(contents.includes('@NgModule') ? after.keys() : own)) continue;
		after.set(file, removeClass(after.get(file) ?? contents));
	}
	return new Map([...after].filter(([file, contents]) => contents !== before.get(file)));
}

export default migrateToggleGenerator;
