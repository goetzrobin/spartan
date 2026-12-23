import { formatFiles, logger, type Tree, visitNotIgnoredFiles } from '@nx/devkit';
import { basename } from 'path';
import { isBinaryPath } from '../migrate-brain-imports/utils/binary-extensions';
import importMap from './import-map';
import { hasNameOf1x } from './names-in-2';
import type { MigrateModuleImportsGeneratorSchema } from './schema';

export async function migrateModuleImportsGenerator(tree: Tree, options: MigrateModuleImportsGeneratorSchema) {
	const changed = new Set<string>();
	const isOf1x = hasNameOf1x(tree);
	for (const [from, to] of Object.entries(importMap)) {
		replaceUsages(tree, from, to, changed, isOf1x);
	}

	deduplicateImports(tree, changed);

	if (!options.skipFormat) {
		await formatFiles(tree);
	}
}

// based on https://github.com/nrwl/nx/blob/master/packages/devkit/src/utils/replace-package.ts
function replaceUsages(
	tree: Tree,
	oldPackageName: string,
	newPackageName: string,
	changed: Set<string>,
	isOf1x: ReturnType<typeof hasNameOf1x>,
) {
	visitNotIgnoredFiles(tree, '.', (path) => {
		if (isBinaryPath(path)) {
			return;
		}

		const ignoredFiles = [
			'yarn.lock',
			'package-lock.json',
			'pnpm-lock.yaml',
			'bun.lockb',
			'CHANGELOG.md',
			// this is relevant for this repo only - and this file is auto-generated
			'supported-ui-libraries.json',
			// we don't want to replace usages in the import map as these are used to detect the usages
			'import-map.ts',
		];
		if (ignoredFiles.includes(basename(path))) {
			return;
		}

		try {
			const contents = tree.read(path).toString();

			if (!contents.includes(oldPackageName) || !isOf1x(path, contents, oldPackageName)) {
				return;
			}

			const regex = new RegExp(`(?<!export\\s+class\\s+)\\b${oldPackageName}\\b`, 'g');

			tree.write(path, contents.replace(new RegExp(regex, 'g'), newPackageName));
			changed.add(path);
		} catch {
			logger.warn(
				`${path}: could not replace ${oldPackageName} with ${newPackageName}. The file could not be rewritten automatically. Fix: replace \`${oldPackageName}\` with \`${newPackageName}\` in it by hand.`,
			);
		}
	});
}

function deduplicateImports(tree: Tree, changed: ReadonlySet<string>) {
	changed.forEach((path) => {
		if (isBinaryPath(path)) return;

		try {
			let contents = tree.read(path)!.toString();
			if (!contents.includes('@spartan-ng/brain') && !contents.includes('@spartan-ng/helm')) return;

			// -----------------------------
			// Step 1: Deduplicate import statements (brain + helm)
			// -----------------------------
			const importRegex = /import\s+{([^}]+)}\s+from\s+'(@spartan-ng\/(brain|helm)\/[^']+)';/g;

			const importMap: Record<string, Set<string>> = {};

			[...contents.matchAll(importRegex)].forEach((match) => {
				const identifiers = match[1]
					.split(',')
					.map((i) => i.trim())
					.filter(Boolean);
				const modulePath = match[2];

				if (!importMap[modulePath]) importMap[modulePath] = new Set();
				identifiers.forEach((i) => importMap[modulePath].add(i));
			});

			if (Object.keys(importMap).length > 0) {
				contents = contents.replace(importRegex, '');
				const dedupImports = Object.entries(importMap)
					.map(([modulePath, identifiers]) => `import { ${[...identifiers].join(', ')} } from '${modulePath}';`)
					.join('\n');
				contents = dedupImports + '\n' + contents;
			}

			// -----------------------------
			// Step 2: Deduplicate @Component/@NgModule imports array
			// -----------------------------
			const importsArrayRegex = /imports\s*:\s*\[([\s\S]*?)\]/g;
			contents = contents.replace(importsArrayRegex, (match, inner) => {
				const identifiers = inner
					.split(',')
					.map((i) => i.trim())
					.filter(Boolean);

				const deduped = Array.from(new Set(identifiers));
				return `imports: [${deduped.join(', ')}]`;
			});

			tree.write(path, contents);
		} catch {
			logger.warn(
				`${path}: could not deduplicate the imports. The imports array could not be rewritten automatically. Fix: remove the repeated entries from its \`imports: [...]\` by hand.`,
			);
		}
	});
}

export default migrateModuleImportsGenerator;
